<script setup lang="ts">
import { useAuthStore } from './stores/auth'
import { useAccessibilityStore } from './stores/accessibility'
import { onLaunch, onShow } from '@dcloudio/uni-app'

const authStore = useAuthStore()
const a11yStore = useAccessibilityStore()

onLaunch(() => {
  a11yStore.init()
  authStore.init()
})

onShow(() => {
  // Check token validity on app resume
})
</script>

<template>
  <view />
</template>

<style lang="scss">
// Global styles - accessibility-first design
page {
  --primary-color: #4B7BEC;
  --primary-light: #EFF3FF;
  --success-color: #20BF6B;
  --danger-color: #FC5C65;
  --warning-color: #FED330;
  --text-primary: #1a1a1a;
  --text-secondary: #666;
  --text-placeholder: #999;
  --border-color: #E5E5E5;
  --bg-color: #F5F6FA;
  --card-bg: #FFFFFF;
  --base-font-size: 28rpx;
  --font-scale: 1;

  font-size: var(--base-font-size);
  color: var(--text-primary);
  background-color: var(--bg-color);
}

// Ensure minimum tap target size (44x44px = 88rpx)
button, .tap-target {
  min-height: 88rpx;
  min-width: 88rpx;
}

.container {
  padding: 24rpx;
}

.card {
  background: var(--card-bg);
  border-radius: 16rpx;
  padding: 24rpx;
  margin-bottom: 16rpx;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.06);
}

.section-title {
  font-size: 32rpx;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 16rpx;
}

.btn-primary {
  background: var(--primary-color);
  color: #fff;
  border-radius: 12rpx;
  font-size: 30rpx;
  font-weight: 500;
  height: 88rpx;
  line-height: 88rpx;
  text-align: center;
  border: none;
}

.btn-outline {
  background: transparent;
  color: var(--primary-color);
  border: 2rpx solid var(--primary-color);
  border-radius: 12rpx;
  font-size: 30rpx;
  height: 88rpx;
  line-height: 88rpx;
  text-align: center;
}

.tag {
  display: inline-flex;
  align-items: center;
  padding: 4rpx 16rpx;
  border-radius: 8rpx;
  font-size: 22rpx;

  &.tag-primary { background: var(--primary-light); color: var(--primary-color); }
  &.tag-success { background: #E8F8F0; color: var(--success-color); }
  &.tag-warning { background: #FFF9E6; color: #F9A825; }
  &.tag-danger { background: #FFF0F1; color: var(--danger-color); }
  &.tag-gray { background: #F5F5F5; color: var(--text-secondary); }
}

.divider {
  height: 1rpx;
  background: var(--border-color);
  margin: 16rpx 0;
}
</style>
