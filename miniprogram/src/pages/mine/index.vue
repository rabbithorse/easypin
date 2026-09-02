<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { useAuthStore } from '../../stores/auth'
import { profileApi } from '../../api/profile'
import { disabilityLabel } from '../../utils/labels'

const authStore = useAuthStore()
const stats = ref({ applications: 0, favorites: 0, interviews: 0 })

function maskPhone(phone: string): string {
  if (!phone || phone.length < 11) return phone
  return phone.slice(0, 3) + '****' + phone.slice(-4)
}

async function loadStats() {
  try {
    const res = await profileApi.getStats()
    stats.value = res as any
  } catch (_e) { }
}

function getStatusLabel(): string {
  const status = authStore.user?.status
  if (status === 'ACTIVE') return '正常'
  if (status === 'PENDING') return '审核中'
  if (status === 'SUSPENDED') return '已暂停'
  return status || ''
}

function getStatusClass(): string {
  const status = authStore.user?.status
  if (status === 'ACTIVE') return 'tag-success'
  if (status === 'PENDING') return 'tag-warning'
  return 'tag-gray'
}

function goResume() {
  uni.navigateTo({ url: '/pages/profile/resume' })
}

function goApplications() {
  uni.navigateTo({ url: '/pages/profile/applications' })
}

function goFavorites() {
  uni.navigateTo({ url: '/pages/profile/favorites' })
}

function goInterviews() {
  uni.navigateTo({ url: '/pages/interview/index' })
}

function goSettings() {
  uni.navigateTo({ url: '/pages/profile/settings' })
}

function handleLogout() {
  uni.showModal({
    title: '确认退出',
    content: '确定要退出登录吗？',
    confirmText: '退出',
    confirmColor: '#FC5C65',
    success: (res) => {
      if (res.confirm) {
        authStore.logout()
      }
    },
  })
}

onShow(() => {
  loadStats()
})
</script>

<template>
  <view class="page">
    <scroll-view scroll-y class="scroll-view">
      <!-- User info header -->
      <view class="profile-header">
        <view class="avatar-wrap">
          <image
            v-if="authStore.user?.avatar_url"
            :src="authStore.user.avatar_url"
            mode="aspectFill"
            class="avatar"
          />
          <view v-else class="avatar-placeholder">
            <text class="avatar-initial">
              {{ authStore.user?.name?.[0] || '我' }}
            </text>
          </view>
        </view>
        <view class="user-info">
          <view class="name-row">
            <text class="user-name">{{ authStore.user?.name || '未设置姓名' }}</text>
            <view class="status-tag" :class="getStatusClass()">
              <text>{{ getStatusLabel() }}</text>
            </view>
          </view>
          <text class="user-phone">{{ maskPhone(authStore.user?.phone || '') }}</text>
          <view v-if="authStore.user?.disability_types?.length" class="disability-row">
            <view
              v-for="type in authStore.user.disability_types.slice(0, 3)"
              :key="type"
              class="disability-chip"
            >
              <text>{{ disabilityLabel(type) }}残障</text>
            </view>
          </view>
        </view>
      </view>

      <!-- Quick stats -->
      <view class="stats-row">
        <view class="stat-item" @tap="goApplications">
          <text class="stat-number">{{ stats.applications }}</text>
          <text class="stat-label">投递</text>
        </view>
        <view class="stat-divider" />
        <view class="stat-item" @tap="goFavorites">
          <text class="stat-number">{{ stats.favorites }}</text>
          <text class="stat-label">收藏</text>
        </view>
        <view class="stat-divider" />
        <view class="stat-item" @tap="goInterviews">
          <text class="stat-number">{{ stats.interviews }}</text>
          <text class="stat-label">面试</text>
        </view>
      </view>

      <!-- Pending notice -->
      <view v-if="authStore.isPending" class="pending-banner">
        <text class="pending-icon">⏳</text>
        <view>
          <text class="pending-title">账号审核中</text>
          <text class="pending-sub">通常1-3个工作日完成，审核通过后可正常使用</text>
        </view>
      </view>

      <!-- Menu list -->
      <view class="menu-section">
        <view class="menu-item" @tap="goResume">
          <view class="menu-icon-wrap" style="background: #EFF3FF;">
            <text>📄</text>
          </view>
          <text class="menu-label">我的简历</text>
          <text class="menu-arrow">›</text>
        </view>
        <view class="menu-item" @tap="goApplications">
          <view class="menu-icon-wrap" style="background: #E8F8F0;">
            <text>📋</text>
          </view>
          <text class="menu-label">投递记录</text>
          <view v-if="stats.applications" class="menu-badge">
            <text>{{ stats.applications }}</text>
          </view>
          <text class="menu-arrow">›</text>
        </view>
        <view class="menu-item" @tap="goFavorites">
          <view class="menu-icon-wrap" style="background: #FFF0F1;">
            <text>❤️</text>
          </view>
          <text class="menu-label">收藏职位</text>
          <text class="menu-arrow">›</text>
        </view>
        <view class="menu-item" @tap="goInterviews">
          <view class="menu-icon-wrap" style="background: #FFF9E6;">
            <text>📅</text>
          </view>
          <text class="menu-label">面试通知</text>
          <text class="menu-arrow">›</text>
        </view>
        <view class="menu-item" @tap="goSettings">
          <view class="menu-icon-wrap" style="background: #F4F0FF;">
            <text>⚙️</text>
          </view>
          <text class="menu-label">设置</text>
          <text class="menu-arrow">›</text>
        </view>
      </view>

      <!-- Logout -->
      <view class="logout-wrap">
        <button class="btn-logout" @tap="handleLogout">退出登录</button>
      </view>

      <view class="version-info">
        <text>EasyPin v1.0.0 · 残疾人求职平台</text>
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

.scroll-view { flex: 1; }

.profile-header {
  display: flex;
  align-items: flex-start;
  gap: 24rpx;
  background: linear-gradient(135deg, #4B7BEC, #6C8FFF);
  padding: 48rpx 32rpx 40rpx;
}

.avatar-wrap {
  flex-shrink: 0;
}

.avatar {
  width: 120rpx;
  height: 120rpx;
  border-radius: 50%;
  border: 4rpx solid rgba(255,255,255,0.5);
}

.avatar-placeholder {
  width: 120rpx;
  height: 120rpx;
  border-radius: 50%;
  background: rgba(255,255,255,0.2);
  display: flex;
  align-items: center;
  justify-content: center;
  border: 4rpx solid rgba(255,255,255,0.5);
}

.avatar-initial {
  font-size: 48rpx;
  color: #fff;
  font-weight: 700;
}

.user-info { flex: 1; }

.name-row {
  display: flex;
  align-items: center;
  gap: 12rpx;
  margin-bottom: 8rpx;
}

.user-name {
  font-size: 36rpx;
  font-weight: 700;
  color: #fff;
}

.status-tag {
  padding: 4rpx 14rpx;
  border-radius: 12rpx;
  font-size: 20rpx;
  font-weight: 500;

  &.tag-success { background: rgba(32,191,107,0.2); color: #fff; }
  &.tag-warning { background: rgba(254,211,48,0.3); color: #fff; }
  &.tag-gray { background: rgba(255,255,255,0.2); color: #fff; }
}

.user-phone {
  font-size: 26rpx;
  color: rgba(255,255,255,0.75);
  display: block;
  margin-bottom: 12rpx;
}

.disability-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8rpx;
}

.disability-chip {
  height: 40rpx;
  padding: 0 12rpx;
  background: rgba(255,255,255,0.2);
  border-radius: 8rpx;
  display: flex;
  align-items: center;
  text { font-size: 20rpx; color: rgba(255,255,255,0.9); }
}

.stats-row {
  display: flex;
  background: #fff;
  margin-bottom: 16rpx;
  padding: 8rpx 0;
}

.stat-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 20rpx 0;
  min-height: 88rpx;
  justify-content: center;
}

.stat-number {
  font-size: 36rpx;
  font-weight: 700;
  color: #4B7BEC;
  display: block;
  margin-bottom: 6rpx;
}

.stat-label { font-size: 22rpx; color: #999; }

.stat-divider {
  width: 1rpx;
  background: #eee;
  margin: 12rpx 0;
}

.pending-banner {
  display: flex;
  align-items: flex-start;
  gap: 16rpx;
  background: #FFF9E6;
  padding: 20rpx 32rpx;
  margin-bottom: 16rpx;
  border-left: 6rpx solid #FED330;
}

.pending-icon { font-size: 36rpx; }
.pending-title { font-size: 26rpx; font-weight: 600; color: #F9A825; display: block; margin-bottom: 4rpx; }
.pending-sub { font-size: 22rpx; color: #999; display: block; }

.menu-section {
  background: #fff;
  border-radius: 16rpx;
  margin: 0 16rpx 16rpx;
  overflow: hidden;
}

.menu-item {
  display: flex;
  align-items: center;
  padding: 0 28rpx;
  height: 104rpx;
  border-bottom: 1rpx solid #F5F5F5;
  gap: 20rpx;

  &:last-child { border-bottom: none; }
  &:active { background: #F9F9F9; }
}

.menu-icon-wrap {
  width: 64rpx;
  height: 64rpx;
  border-radius: 16rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 32rpx;
  flex-shrink: 0;
}

.menu-label {
  flex: 1;
  font-size: 28rpx;
  color: #1a1a1a;
  font-weight: 500;
}

.menu-badge {
  background: #FC5C65;
  border-radius: 16rpx;
  min-width: 36rpx;
  height: 36rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 8rpx;
  text { font-size: 18rpx; color: #fff; }
}

.menu-arrow {
  font-size: 36rpx;
  color: #ccc;
}

.logout-wrap {
  padding: 16rpx 32rpx;
  margin-bottom: 16rpx;
}

.btn-logout {
  width: 100%;
  height: 88rpx;
  background: #fff;
  color: #FC5C65;
  border-radius: 16rpx;
  font-size: 28rpx;
  font-weight: 500;
  border: 2rpx solid #FC5C65;
  display: flex;
  align-items: center;
  justify-content: center;
}

.version-info {
  text-align: center;
  padding: 20rpx 0 40rpx;
  text { font-size: 20rpx; color: #ccc; }
}
</style>
