<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import JobCard from '../../components/JobCard.vue'
import { jobsApi } from '../../api/jobs'

const keyword = ref('')
const results = ref<any[]>([])
const loading = ref(false)
const hasSearched = ref(false)
const noMore = ref(false)
const page = ref(1)
const pageSize = 10
const inputRef = ref<any>(null)

const MAX_HISTORY = 10
const history = ref<string[]>([])

function loadHistory() {
  const saved = uni.getStorageSync('search_history')
  if (saved) {
    history.value = typeof saved === 'string' ? JSON.parse(saved) : saved
  }
}

function saveHistory(kw: string) {
  const list = history.value.filter(h => h !== kw)
  list.unshift(kw)
  history.value = list.slice(0, MAX_HISTORY)
  uni.setStorageSync('search_history', JSON.stringify(history.value))
}

function clearHistory() {
  uni.showModal({
    title: '确认清除',
    content: '确定要清除搜索历史吗？',
    success: (res) => {
      if (res.confirm) {
        history.value = []
        uni.removeStorageSync('search_history')
      }
    },
  })
}

async function doSearch(kw?: string) {
  const q = kw || keyword.value
  if (!q.trim()) {
    uni.showToast({ title: '请输入搜索关键词', icon: 'none' })
    return
  }
  keyword.value = q
  saveHistory(q)
  hasSearched.value = true
  loading.value = true
  page.value = 1
  noMore.value = false
  try {
    const res = await jobsApi.search(q, { page: page.value, page_size: pageSize })
    const list = Array.isArray(res) ? res : (res as any).items || []
    results.value = list
    if (list.length < pageSize) noMore.value = true
    else page.value++
  } catch {
    results.value = []
  } finally {
    loading.value = false
  }
}

async function loadMore() {
  if (loading.value || noMore.value || !hasSearched.value) return
  loading.value = true
  try {
    const res = await jobsApi.search(keyword.value, { page: page.value, page_size: pageSize })
    const list = Array.isArray(res) ? res : (res as any).items || []
    results.value.push(...list)
    if (list.length < pageSize) noMore.value = true
    else page.value++
  } catch (_e) { } finally {
    loading.value = false
  }
}

function goJobDetail(job: any) {
  uni.navigateTo({ url: `/pages/job-detail/index?id=${job.id}` })
}

function clearSearch() {
  keyword.value = ''
  hasSearched.value = false
  results.value = []
}

const suggestedKeywords = ['客服', '数据录入', '平面设计', '电话销售', '文职', '程序员', '会计']

onLoad(() => {
  loadHistory()
})
</script>

<template>
  <view class="page">
    <!-- Search input row -->
    <view class="search-row">
      <view class="input-wrap">
        <text class="search-icon">🔍</text>
        <input
          v-model="keyword"
          class="search-input"
          placeholder="搜索职位、公司、技能"
          placeholder-class="ph"
          confirm-type="search"
          focus
          @confirm="doSearch()"
        />
        <text v-if="keyword" class="clear-btn" @tap="clearSearch">✕</text>
      </view>
      <text class="cancel-btn" @tap="uni.navigateBack()">取消</text>
    </view>

    <!-- Content area -->
    <scroll-view scroll-y class="content" @scrolltolower="loadMore">
      <!-- Before search: history + suggestions -->
      <view v-if="!hasSearched">
        <!-- Search history -->
        <view v-if="history.length > 0" class="section">
          <view class="section-header">
            <text class="section-title">搜索历史</text>
            <text class="clear-history" @tap="clearHistory">清除</text>
          </view>
          <view class="keyword-tags">
            <view
              v-for="h in history"
              :key="h"
              class="keyword-tag"
              @tap="doSearch(h)"
            >
              {{ h }}
            </view>
          </view>
        </view>

        <!-- Suggestions -->
        <view class="section">
          <text class="section-title">热门搜索</text>
          <view class="keyword-tags">
            <view
              v-for="kw in suggestedKeywords"
              :key="kw"
              class="keyword-tag hot"
              @tap="doSearch(kw)"
            >
              {{ kw }}
            </view>
          </view>
        </view>
      </view>

      <!-- Search results -->
      <view v-else class="results">
        <view v-if="loading && results.length === 0" class="loading-state">
          <text>搜索中...</text>
        </view>
        <view v-else-if="results.length === 0" class="empty-state">
          <text class="empty-icon">🔍</text>
          <text class="empty-title">没有找到相关职位</text>
          <text class="empty-sub">换个关键词试试</text>
          <view class="suggest-row">
            <text class="suggest-label">猜你想找：</text>
            <view
              v-for="kw in suggestedKeywords.slice(0, 4)"
              :key="kw"
              class="keyword-tag"
              @tap="doSearch(kw)"
            >
              {{ kw }}
            </view>
          </view>
        </view>
        <view v-else>
          <text class="result-count">找到 {{ results.length }} 个职位</text>
          <JobCard
            v-for="job in results"
            :key="job.id"
            :job="job"
            @click="goJobDetail"
          />
          <view v-if="loading" class="loading-more">
            <text>加载中...</text>
          </view>
          <view v-if="noMore" class="no-more">
            <text>已显示全部结果</text>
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

.search-row {
  display: flex;
  align-items: center;
  background: #fff;
  padding: 16rpx 24rpx;
  gap: 16rpx;
  position: sticky;
  top: 0;
  z-index: 100;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.06);
}

.input-wrap {
  flex: 1;
  height: 72rpx;
  background: #F5F6FA;
  border-radius: 36rpx;
  display: flex;
  align-items: center;
  padding: 0 20rpx;
  gap: 12rpx;
}

.search-icon { font-size: 28rpx; color: #999; }

.search-input {
  flex: 1;
  font-size: 28rpx;
  color: #1a1a1a;
  height: 100%;
}

.ph { color: #bbb; }

.clear-btn {
  font-size: 24rpx;
  color: #999;
  padding: 8rpx;
  min-height: 44rpx;
  display: flex;
  align-items: center;
}

.cancel-btn {
  font-size: 28rpx;
  color: #4B7BEC;
  white-space: nowrap;
  padding: 8rpx;
  min-height: 88rpx;
  display: flex;
  align-items: center;
}

.content { flex: 1; padding: 16rpx; }

.section {
  background: #fff;
  border-radius: 16rpx;
  padding: 24rpx;
  margin-bottom: 16rpx;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16rpx;
}

.section-title { font-size: 28rpx; font-weight: 600; color: #1a1a1a; }

.clear-history {
  font-size: 24rpx;
  color: #999;
  padding: 8rpx;
  min-height: 88rpx;
  display: flex;
  align-items: center;
}

.keyword-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
}

.keyword-tag {
  height: 60rpx;
  padding: 0 24rpx;
  background: #F5F6FA;
  border-radius: 30rpx;
  display: flex;
  align-items: center;
  font-size: 26rpx;
  color: #555;

  &.hot {
    background: #FFF4ED;
    color: #FD9644;
  }

  &:active { opacity: 0.7; }
}

.results { padding: 0; }

.result-count {
  font-size: 24rpx;
  color: #999;
  display: block;
  padding: 8rpx 4rpx 16rpx;
}

.loading-state, .loading-more, .no-more {
  text-align: center;
  padding: 40rpx;
  text { font-size: 24rpx; color: #bbb; }
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 80rpx 40rpx;
  background: #fff;
  border-radius: 16rpx;
}

.empty-icon { font-size: 80rpx; margin-bottom: 20rpx; }
.empty-title { font-size: 30rpx; color: #999; margin-bottom: 8rpx; }
.empty-sub { font-size: 24rpx; color: #ccc; margin-bottom: 32rpx; }

.suggest-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12rpx;
}

.suggest-label { font-size: 24rpx; color: #999; }
</style>
