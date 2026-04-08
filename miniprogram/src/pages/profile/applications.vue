<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { applicationsApi } from '../../api/applications'

const allApplications = ref<any[]>([])
const loading = ref(false)
const refreshing = ref(false)
const activeTab = ref('all')

const tabs = [
  { key: 'all', label: '全部' },
  { key: 'APPLIED', label: '待处理' },
  { key: 'INTERVIEW', label: '面试' },
  { key: 'ACCEPTED', label: '已录用' },
  { key: 'REJECTED', label: '已拒绝' },
]

const filteredApplications = computed(() => {
  if (activeTab.value === 'all') return allApplications.value
  return allApplications.value.filter(a => a.status === activeTab.value)
})

async function loadApplications() {
  loading.value = true
  try {
    const res = await applicationsApi.list()
    allApplications.value = Array.isArray(res) ? res : (res as any).items || []
  } catch (_e) { } finally {
    loading.value = false
    refreshing.value = false
  }
}

async function handleWithdraw(app: any) {
  uni.showModal({
    title: '确认撤回',
    content: `确定要撤回对"${app.job_title}"的申请吗？`,
    confirmText: '确认撤回',
    confirmColor: '#FC5C65',
    success: async (res) => {
      if (res.confirm) {
        try {
          await applicationsApi.withdraw(app.id)
          uni.showToast({ title: '已撤回申请', icon: 'success' })
          loadApplications()
        } catch (_e) { }
      }
    },
  })
}

function goJobDetail(app: any) {
  uni.navigateTo({ url: `/pages/job-detail/index?id=${app.job_id}` })
}

function goChat(app: any) {
  if (app.conversation_id) {
    uni.navigateTo({ url: `/pages/chat/index?id=${app.conversation_id}` })
  }
}

function statusLabel(status: string): string {
  const map: Record<string, string> = {
    APPLIED: '已投递',
    REVIEWING: '审核中',
    INTERVIEW: '面试中',
    ACCEPTED: '已录用',
    REJECTED: '未通过',
    WITHDRAWN: '已撤回',
  }
  return map[status] || status
}

function statusClass(status: string): string {
  const map: Record<string, string> = {
    APPLIED: 'tag-primary',
    REVIEWING: 'tag-warning',
    INTERVIEW: 'tag-warning',
    ACCEPTED: 'tag-success',
    REJECTED: 'tag-danger',
    WITHDRAWN: 'tag-gray',
  }
  return map[status] || 'tag-gray'
}

function formatDate(ts: string): string {
  if (!ts) return ''
  const d = new Date(ts)
  return `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`
}

function tabCount(key: string): number {
  if (key === 'all') return allApplications.value.length
  return allApplications.value.filter(a => a.status === key).length
}

onShow(() => {
  loadApplications()
})
</script>

<template>
  <view class="page">
    <!-- Filter tabs -->
    <scroll-view scroll-x class="tab-row">
      <view
        v-for="tab in tabs"
        :key="tab.key"
        class="tab-btn"
        :class="{ active: activeTab === tab.key }"
        @tap="activeTab = tab.key"
      >
        {{ tab.label }}
        <text v-if="tabCount(tab.key) > 0" class="tab-count">({{ tabCount(tab.key) }})</text>
      </view>
    </scroll-view>

    <!-- Application list -->
    <scroll-view
      scroll-y
      class="list-view"
      refresher-enabled
      :refresher-triggered="refreshing"
      @refresherrefresh="() => { refreshing = true; loadApplications() }"
    >
      <view v-if="loading && allApplications.length === 0" class="loading-state">
        <text>加载中...</text>
      </view>
      <view v-else-if="filteredApplications.length === 0" class="empty-state">
        <text class="empty-icon">📋</text>
        <text class="empty-title">暂无投递记录</text>
        <text class="empty-sub">{{ activeTab === 'all' ? '去发现合适职位并投递吧' : '该分类暂无记录' }}</text>
        <button v-if="activeTab === 'all'" class="btn-go-jobs" @tap="uni.switchTab({ url: '/pages/home/index' })">
          去找工作
        </button>
      </view>

      <view
        v-for="app in filteredApplications"
        :key="app.id"
        class="app-card"
      >
        <view class="app-header">
          <view class="company-logo">
            <image v-if="app.company_logo" :src="app.company_logo" mode="aspectFit" />
            <view v-else class="logo-placeholder">
              <text>{{ (app.company_name || '企')[0] }}</text>
            </view>
          </view>
          <view class="app-info">
            <text class="job-title">{{ app.job_title }}</text>
            <text class="company-name">{{ app.company_name }}</text>
          </view>
          <view class="status-badge" :class="statusClass(app.status)">
            <text>{{ statusLabel(app.status) }}</text>
          </view>
        </view>

        <view class="app-meta">
          <text class="meta-item">投递于 {{ formatDate(app.applied_at) }}</text>
          <text v-if="app.salary_min" class="meta-item">
            {{ app.salary_min / 1000 }}k-{{ app.salary_max / 1000 }}k
          </text>
          <text v-if="app.city" class="meta-item">{{ app.city }}</text>
        </view>

        <!-- Interview info for INTERVIEW status -->
        <view v-if="app.status === 'INTERVIEW' && app.interview_time" class="interview-notice">
          <text class="interview-icon">📅</text>
          <text class="interview-info">面试时间：{{ formatDate(app.interview_time) }}</text>
        </view>

        <view class="app-actions">
          <button class="btn-action outline" @tap="goJobDetail(app)">查看详情</button>
          <button v-if="app.conversation_id" class="btn-action outline primary" @tap="goChat(app)">
            联系HR
          </button>
          <button
            v-if="app.status === 'APPLIED'"
            class="btn-action danger"
            @tap="handleWithdraw(app)"
          >
            撤回申请
          </button>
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

.tab-row {
  background: #fff;
  white-space: nowrap;
  border-bottom: 1rpx solid #eee;
}

.tab-btn {
  display: inline-flex;
  align-items: center;
  gap: 4rpx;
  height: 88rpx;
  padding: 0 28rpx;
  font-size: 26rpx;
  color: #999;

  &.active {
    color: #4B7BEC;
    font-weight: 600;
    border-bottom: 4rpx solid #4B7BEC;
  }
}

.tab-count { font-size: 22rpx; }

.list-view { flex: 1; padding: 16rpx; }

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

.app-card {
  background: #fff;
  border-radius: 16rpx;
  padding: 24rpx;
  margin-bottom: 16rpx;
  box-shadow: 0 2rpx 8rpx rgba(0,0,0,0.05);
}

.app-header {
  display: flex;
  align-items: center;
  gap: 16rpx;
  margin-bottom: 16rpx;
}

.company-logo {
  width: 80rpx;
  height: 80rpx;
  border-radius: 12rpx;
  overflow: hidden;
  flex-shrink: 0;
  image { width: 100%; height: 100%; }
}

.logo-placeholder {
  width: 80rpx;
  height: 80rpx;
  background: #4B7BEC;
  border-radius: 12rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  text { color: #fff; font-size: 28rpx; font-weight: 700; }
}

.app-info { flex: 1; min-width: 0; }
.job-title { font-size: 28rpx; font-weight: 600; color: #1a1a1a; display: block; margin-bottom: 6rpx; }
.company-name { font-size: 24rpx; color: #666; display: block; }

.status-badge {
  padding: 6rpx 16rpx;
  border-radius: 16rpx;
  font-size: 20rpx;
  font-weight: 500;
  white-space: nowrap;
  flex-shrink: 0;

  &.tag-primary { background: #EFF3FF; color: #4B7BEC; }
  &.tag-warning { background: #FFF9E6; color: #F9A825; }
  &.tag-success { background: #E8F8F0; color: #20BF6B; }
  &.tag-danger { background: #FFF0F1; color: #FC5C65; }
  &.tag-gray { background: #F5F5F5; color: #999; }
}

.app-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
  margin-bottom: 16rpx;
}

.meta-item { font-size: 22rpx; color: #999; }

.interview-notice {
  display: flex;
  align-items: center;
  gap: 8rpx;
  background: #EFF3FF;
  border-radius: 8rpx;
  padding: 12rpx 16rpx;
  margin-bottom: 16rpx;
}

.interview-icon { font-size: 24rpx; }
.interview-info { font-size: 24rpx; color: #4B7BEC; }

.app-actions {
  display: flex;
  gap: 12rpx;
}

.btn-action {
  flex: 1;
  height: 72rpx;
  border-radius: 10rpx;
  font-size: 24rpx;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;

  &.outline {
    background: #fff;
    color: #666;
    border: 2rpx solid #E5E5E5;
  }

  &.outline.primary {
    color: #4B7BEC;
    border-color: #4B7BEC;
    background: #EFF3FF;
  }

  &.danger {
    background: #FFF0F1;
    color: #FC5C65;
    border: 2rpx solid #FC5C65;
  }
}
</style>
