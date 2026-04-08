<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import JobCard from '../../components/JobCard.vue'
import { jobsApi } from '../../api/jobs'
import { applicationsApi } from '../../api/applications'

const favorites = ref<any[]>([])
const loading = ref(false)
const refreshing = ref(false)
const sortBy = ref<'time' | 'salary'>('time')
const applyingId = ref<string | null>(null)
const longPressId = ref<string | null>(null)

const sortedFavorites = computed(() => {
  if (sortBy.value === 'salary') {
    return [...favorites.value].sort((a, b) => (b.salary_max || 0) - (a.salary_max || 0))
  }
  return favorites.value
})

async function loadFavorites() {
  loading.value = true
  try {
    const res = await jobsApi.favorites()
    favorites.value = Array.isArray(res) ? res : (res as any).items || []
  } catch (_e) { } finally {
    loading.value = false
    refreshing.value = false
  }
}

function goJobDetail(job: any) {
  longPressId.value = null
  uni.navigateTo({ url: `/pages/job-detail/index?id=${job.id}` })
}

async function quickApply(job: any) {
  uni.showModal({
    title: '快速投递',
    content: `确定要投递"${job.title}"吗？`,
    confirmText: '立即投递',
    success: async (res) => {
      if (res.confirm) {
        applyingId.value = job.id
        try {
          await applicationsApi.apply(job.id)
          uni.showToast({ title: '投递成功！', icon: 'success' })
        } catch (_e) { } finally {
          applyingId.value = null
        }
      }
    },
  })
}

async function removeFromFavorites(jobId: string) {
  longPressId.value = null
  uni.showModal({
    title: '取消收藏',
    content: '确定要取消收藏这个职位吗？',
    success: async (res) => {
      if (res.confirm) {
        try {
          await jobsApi.unfavorite(jobId)
          favorites.value = favorites.value.filter(j => j.id !== jobId)
          uni.showToast({ title: '已取消收藏', icon: 'none' })
        } catch (_e) { }
      }
    },
  })
}

function onLongPress(job: any) {
  longPressId.value = job.id
}

function dismissMenu() {
  longPressId.value = null
}

onShow(() => {
  loadFavorites()
})
</script>

<template>
  <view class="page" @tap="dismissMenu">
    <!-- Sort bar -->
    <view class="sort-bar">
      <text class="sort-label">排序：</text>
      <view
        class="sort-chip"
        :class="{ active: sortBy === 'time' }"
        @tap.stop="sortBy = 'time'"
      >
        收藏时间
      </view>
      <view
        class="sort-chip"
        :class="{ active: sortBy === 'salary' }"
        @tap.stop="sortBy = 'salary'"
      >
        薪资
      </view>
    </view>

    <!-- List -->
    <scroll-view
      scroll-y
      class="list-view"
      refresher-enabled
      :refresher-triggered="refreshing"
      @refresherrefresh="() => { refreshing = true; loadFavorites() }"
    >
      <view v-if="loading && favorites.length === 0" class="loading-state">
        <text>加载中...</text>
      </view>
      <view v-else-if="sortedFavorites.length === 0" class="empty-state">
        <text class="empty-icon">❤️</text>
        <text class="empty-title">还没有收藏的职位</text>
        <text class="empty-sub">在职位详情页点击收藏，就会出现在这里</text>
        <button class="btn-go-jobs" @tap="uni.switchTab({ url: '/pages/home/index' })">
          去找工作
        </button>
      </view>

      <view class="list-padding">
        <view
          v-for="job in sortedFavorites"
          :key="job.id"
          class="job-wrap"
          @longpress="onLongPress(job)"
        >
          <JobCard :job="job" @click="goJobDetail" />

          <!-- Quick action bar -->
          <view class="quick-actions">
            <button
              class="btn-quick-apply"
              :disabled="applyingId === job.id"
              @tap.stop="quickApply(job)"
            >
              {{ applyingId === job.id ? '投递中...' : '⚡ 快速投递' }}
            </button>
            <button class="btn-unfavorite" @tap.stop="removeFromFavorites(job.id)">
              取消收藏
            </button>
          </view>

          <!-- Long press context menu -->
          <view v-if="longPressId === job.id" class="context-menu" @tap.stop>
            <view class="context-item" @tap="goJobDetail(job)">查看详情</view>
            <view class="context-item" @tap="quickApply(job)">快速投递</view>
            <view class="context-item danger" @tap="removeFromFavorites(job.id)">取消收藏</view>
            <view class="context-item cancel" @tap="dismissMenu">取消</view>
          </view>
        </view>
      </view>
    </scroll-view>
  </view>
</template>

<style lang="scss" scoped>
.page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: #F5F6FA;
}

.sort-bar {
  display: flex;
  align-items: center;
  gap: 12rpx;
  background: #fff;
  padding: 16rpx 24rpx;
  border-bottom: 1rpx solid #eee;
}

.sort-label { font-size: 24rpx; color: #999; }

.sort-chip {
  height: 56rpx;
  padding: 0 20rpx;
  border: 2rpx solid #E5E5E5;
  border-radius: 28rpx;
  display: flex;
  align-items: center;
  font-size: 24rpx;
  color: #666;

  &.active {
    border-color: #4B7BEC;
    background: #EFF3FF;
    color: #4B7BEC;
    font-weight: 600;
  }
}

.list-view { flex: 1; }
.list-padding { padding: 16rpx; }

.loading-state, .empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 100rpx 40rpx;
  text { font-size: 28rpx; color: #bbb; }
}

.empty-icon { font-size: 80rpx; margin-bottom: 20rpx; }
.empty-title { font-size: 30rpx; color: #999; margin-bottom: 8rpx; }
.empty-sub { font-size: 24rpx; color: #ccc; margin-bottom: 32rpx; }

.btn-go-jobs {
  height: 88rpx;
  padding: 0 48rpx;
  background: #4B7BEC;
  color: #fff;
  border-radius: 44rpx;
  font-size: 28rpx;
  font-weight: 500;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
}

.job-wrap {
  position: relative;
  margin-bottom: 4rpx;
}

.quick-actions {
  display: flex;
  gap: 12rpx;
  padding: 0 0 16rpx;
  background: #fff;
  border-radius: 0 0 16rpx 16rpx;
  margin-top: -12rpx;
  padding: 0 24rpx 20rpx;
}

.btn-quick-apply {
  flex: 2;
  height: 72rpx;
  background: #4B7BEC;
  color: #fff;
  border-radius: 12rpx;
  font-size: 26rpx;
  font-weight: 500;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;

  &[disabled] { opacity: 0.6; }
}

.btn-unfavorite {
  flex: 1;
  height: 72rpx;
  background: #fff;
  color: #FC5C65;
  border: 2rpx solid #FC5C65;
  border-radius: 12rpx;
  font-size: 24rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}

.context-menu {
  position: absolute;
  right: 24rpx;
  top: 80rpx;
  background: #fff;
  border-radius: 16rpx;
  box-shadow: 0 8rpx 32rpx rgba(0,0,0,0.15);
  overflow: hidden;
  z-index: 10;
  min-width: 200rpx;
}

.context-item {
  height: 88rpx;
  padding: 0 32rpx;
  display: flex;
  align-items: center;
  font-size: 28rpx;
  color: #333;
  border-bottom: 1rpx solid #F5F5F5;

  &:last-child { border-bottom: none; }
  &.danger { color: #FC5C65; }
  &.cancel { color: #999; }
  &:active { background: #F5F6FA; }
}
</style>
