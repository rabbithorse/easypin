<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { conversationsApi } from '../../api/conversations'

const activeTab = ref<'chat' | 'notify'>('chat')
const conversations = ref<any[]>([])
const notifications = ref<any[]>([])
const loadingConv = ref(false)
const loadingNotif = ref(false)
const refreshing = ref(false)

async function loadConversations() {
  loadingConv.value = true
  try {
    const res = await conversationsApi.list()
    conversations.value = Array.isArray(res) ? res : (res as any).items || []
  } catch (_e) { } finally {
    loadingConv.value = false
    refreshing.value = false
  }
}

async function loadNotifications() {
  loadingNotif.value = true
  try {
    // Mock notifications structure - uses profile API's general request
    const res = await import('../../api/http').then(m =>
      m.request('/notifications')
    )
    notifications.value = Array.isArray(res) ? res : (res as any).items || []
  } catch {
    notifications.value = []
  } finally {
    loadingNotif.value = false
  }
}

function goChat(conv: any) {
  uni.navigateTo({ url: `/pages/chat/index?id=${conv.id}&title=${encodeURIComponent(conv.company_name || '')}` })
}

function handleNotificationTap(notif: any) {
  if (notif.type === 'INTERVIEW') {
    uni.navigateTo({ url: '/pages/interview/index' })
  } else if (notif.type === 'APPLICATION') {
    uni.navigateTo({ url: '/pages/profile/applications' })
  } else if (notif.type === 'JOB_MATCH' && notif.job_id) {
    uni.navigateTo({ url: `/pages/job-detail/index?id=${notif.job_id}` })
  }
}

function formatTime(ts: string): string {
  if (!ts) return ''
  const now = new Date()
  const d = new Date(ts)
  const diff = (now.getTime() - d.getTime()) / 1000
  if (diff < 60) return '刚刚'
  if (diff < 3600) return Math.floor(diff / 60) + '分钟前'
  if (diff < 86400) return Math.floor(diff / 3600) + '小时前'
  if (diff < 604800) return Math.floor(diff / 86400) + '天前'
  return `${d.getMonth() + 1}/${d.getDate()}`
}

function notifIcon(type: string): string {
  const map: Record<string, string> = {
    INTERVIEW: '📅',
    APPLICATION: '📋',
    JOB_MATCH: '✨',
    SYSTEM: '🔔',
  }
  return map[type] || '🔔'
}

function notifColor(type: string): string {
  const map: Record<string, string> = {
    INTERVIEW: '#4B7BEC',
    APPLICATION: '#20BF6B',
    JOB_MATCH: '#FD9644',
    SYSTEM: '#999',
  }
  return map[type] || '#999'
}

function onRefresh() {
  refreshing.value = true
  if (activeTab.value === 'chat') loadConversations()
  else loadNotifications()
}

onShow(() => {
  loadConversations()
  loadNotifications()
})
</script>

<template>
  <view class="page">
    <!-- Tabs -->
    <view class="tab-row">
      <view
        class="tab-btn"
        :class="{ active: activeTab === 'chat' }"
        @tap="activeTab = 'chat'"
      >
        沟通
        <view v-if="conversations.filter(c => c.unread_count > 0).length" class="tab-badge">
          {{ conversations.filter(c => c.unread_count > 0).length }}
        </view>
      </view>
      <view
        class="tab-btn"
        :class="{ active: activeTab === 'notify' }"
        @tap="activeTab = 'notify'"
      >
        通知
        <view v-if="notifications.filter(n => !n.is_read).length" class="tab-badge">
          {{ notifications.filter(n => !n.is_read).length }}
        </view>
      </view>
    </view>

    <!-- Conversations -->
    <scroll-view
      v-if="activeTab === 'chat'"
      scroll-y
      class="list-view"
      refresher-enabled
      :refresher-triggered="refreshing"
      @refresherrefresh="onRefresh"
    >
      <view v-if="loadingConv && conversations.length === 0" class="loading-state">
        <text>加载中...</text>
      </view>
      <view v-else-if="conversations.length === 0" class="empty-state">
        <text class="empty-icon">💬</text>
        <text class="empty-title">暂无消息</text>
        <text class="empty-sub">投递职位后与HR沟通吧</text>
      </view>
      <view
        v-for="conv in conversations"
        :key="conv.id"
        class="conv-item"
        @tap="goChat(conv)"
      >
        <view class="conv-logo">
          <image v-if="conv.company?.logo_url" :src="conv.company.logo_url" mode="aspectFit" />
          <view v-else class="logo-placeholder">
            <text>{{ (conv.company?.name || '企')[0] }}</text>
          </view>
          <view v-if="conv.unread_count > 0" class="unread-badge">
            <text>{{ conv.unread_count > 99 ? '99+' : conv.unread_count }}</text>
          </view>
        </view>
        <view class="conv-body">
          <view class="conv-header">
            <text class="conv-company">{{ conv.company?.name }}</text>
            <text class="conv-time">{{ formatTime(conv.last_message_at) }}</text>
          </view>
          <text class="conv-job">{{ conv.job?.title }}</text>
          <text class="conv-preview" :class="{ unread: conv.unread_count > 0 }">
            {{ conv.last_message?.content || '暂无消息' }}
          </text>
        </view>
      </view>
    </scroll-view>

    <!-- Notifications -->
    <scroll-view
      v-if="activeTab === 'notify'"
      scroll-y
      class="list-view"
      refresher-enabled
      :refresher-triggered="refreshing"
      @refresherrefresh="onRefresh"
    >
      <view v-if="loadingNotif && notifications.length === 0" class="loading-state">
        <text>加载中...</text>
      </view>
      <view v-else-if="notifications.length === 0" class="empty-state">
        <text class="empty-icon">🔔</text>
        <text class="empty-title">暂无通知</text>
        <text class="empty-sub">新消息将在这里显示</text>
      </view>
      <view
        v-for="notif in notifications"
        :key="notif.id"
        class="notif-item"
        :class="{ unread: !notif.is_read }"
        @tap="handleNotificationTap(notif)"
      >
        <view class="notif-icon-wrap" :style="{ background: notifColor(notif.type) + '20' }">
          <text class="notif-icon">{{ notifIcon(notif.type) }}</text>
        </view>
        <view class="notif-body">
          <text class="notif-title">{{ notif.title }}</text>
          <text class="notif-content">{{ notif.content }}</text>
          <text class="notif-time">{{ formatTime(notif.created_at) }}</text>
        </view>
        <view v-if="!notif.is_read" class="unread-dot" />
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
  display: flex;
  background: #fff;
  border-bottom: 1rpx solid #eee;
}

.tab-btn {
  flex: 1;
  height: 88rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28rpx;
  color: #999;
  gap: 8rpx;
  position: relative;

  &.active {
    color: #4B7BEC;
    font-weight: 600;
    border-bottom: 4rpx solid #4B7BEC;
  }
}

.tab-badge {
  background: #FC5C65;
  color: #fff;
  font-size: 18rpx;
  min-width: 32rpx;
  height: 32rpx;
  border-radius: 16rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 6rpx;
}

.list-view { flex: 1; }

.conv-item {
  display: flex;
  align-items: center;
  padding: 24rpx 32rpx;
  background: #fff;
  border-bottom: 1rpx solid #F5F5F5;
  min-height: 120rpx;

  &:active { background: #F9F9F9; }
}

.conv-logo {
  width: 96rpx;
  height: 96rpx;
  border-radius: 16rpx;
  overflow: hidden;
  position: relative;
  margin-right: 20rpx;
  flex-shrink: 0;
  image { width: 100%; height: 100%; }
}

.logo-placeholder {
  width: 96rpx;
  height: 96rpx;
  background: #4B7BEC;
  border-radius: 16rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  text { color: #fff; font-size: 32rpx; font-weight: 700; }
}

.unread-badge {
  position: absolute;
  top: -8rpx;
  right: -8rpx;
  background: #FC5C65;
  border-radius: 16rpx;
  min-width: 36rpx;
  height: 36rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 6rpx;
  border: 2rpx solid #fff;
  text { font-size: 18rpx; color: #fff; }
}

.conv-body { flex: 1; min-width: 0; }

.conv-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6rpx;
}

.conv-company {
  font-size: 30rpx;
  font-weight: 600;
  color: #1a1a1a;
}

.conv-time {
  font-size: 22rpx;
  color: #bbb;
  flex-shrink: 0;
  margin-left: 12rpx;
}

.conv-job {
  font-size: 22rpx;
  color: #999;
  display: block;
  margin-bottom: 6rpx;
}

.conv-preview {
  font-size: 26rpx;
  color: #999;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  display: block;
  &.unread { color: #333; font-weight: 500; }
}

.notif-item {
  display: flex;
  align-items: flex-start;
  padding: 24rpx 32rpx;
  background: #fff;
  border-bottom: 1rpx solid #F5F5F5;
  gap: 20rpx;
  min-height: 120rpx;

  &.unread { background: #FAFCFF; }
  &:active { background: #F5F6FA; }
}

.notif-icon-wrap {
  width: 72rpx;
  height: 72rpx;
  border-radius: 16rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.notif-icon { font-size: 36rpx; }

.notif-body { flex: 1; min-width: 0; }
.notif-title { font-size: 28rpx; font-weight: 600; color: #1a1a1a; display: block; margin-bottom: 8rpx; }
.notif-content { font-size: 26rpx; color: #666; line-height: 1.5; display: block; margin-bottom: 8rpx; }
.notif-time { font-size: 22rpx; color: #bbb; display: block; }

.unread-dot {
  width: 16rpx;
  height: 16rpx;
  background: #FC5C65;
  border-radius: 50%;
  margin-top: 8rpx;
  flex-shrink: 0;
}

.loading-state, .empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 120rpx 40rpx;
  text { font-size: 28rpx; color: #bbb; }
}

.empty-icon { font-size: 80rpx; margin-bottom: 20rpx; }
.empty-title { font-size: 30rpx; color: #999; margin-bottom: 8rpx; }
.empty-sub { font-size: 24rpx; color: #ccc; }
</style>
