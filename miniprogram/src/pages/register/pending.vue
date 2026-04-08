<script setup lang="ts">
import { computed } from 'vue'

const expectedDate = computed(() => {
  const d = new Date()
  d.setDate(d.getDate() + 3)
  const m = d.getMonth() + 1
  const day = d.getDate()
  return `${m}月${day}日`
})

function goLogin() {
  uni.reLaunch({ url: '/pages/login/index' })
}

function contactSupport() {
  uni.makePhoneCall({ phoneNumber: '400-000-0000' })
}
</script>

<template>
  <view class="page">
    <!-- Step indicator -->
    <view class="step-bar">
      <view v-for="n in 4" :key="n" class="step-item">
        <view class="step-circle" :class="{ active: n === 4, done: n < 4 }">
          <text>{{ n < 4 ? '✓' : n }}</text>
        </view>
        <text class="step-label" :class="{ active: n === 4 }">
          {{ ['基本信息','完善简历','补充信息','等待审核'][n-1] }}
        </text>
        <view v-if="n < 4" class="step-line done" />
      </view>
    </view>

    <view class="content">
      <!-- Success animation area -->
      <view class="success-icon-wrap">
        <view class="success-ring outer" />
        <view class="success-ring inner" />
        <view class="success-check">
          <text>✓</text>
        </view>
      </view>

      <text class="success-title">提交成功！</text>
      <text class="success-sub">您的注册申请已提交</text>

      <!-- Review info card -->
      <view class="review-card">
        <view class="review-row">
          <text class="review-icon">⏳</text>
          <view class="review-info">
            <text class="review-label">审核时间</text>
            <text class="review-value">通常需要 1-3 个工作日</text>
          </view>
        </view>
        <view class="divider" />
        <view class="review-row">
          <text class="review-icon">📅</text>
          <view class="review-info">
            <text class="review-label">预计完成</text>
            <text class="review-value">{{ expectedDate }}前</text>
          </view>
        </view>
        <view class="divider" />
        <view class="review-row">
          <text class="review-icon">📲</text>
          <view class="review-info">
            <text class="review-label">审核结果</text>
            <text class="review-value">将以短信和站内通知告知</text>
          </view>
        </view>
      </view>

      <!-- Tips -->
      <view class="tips-card">
        <text class="tips-title">审核须知</text>
        <view class="tip-item">
          <text class="tip-dot">·</text>
          <text class="tip-text">请确保提交的信息真实准确</text>
        </view>
        <view class="tip-item">
          <text class="tip-dot">·</text>
          <text class="tip-text">残疾证照片需清晰完整</text>
        </view>
        <view class="tip-item">
          <text class="tip-dot">·</text>
          <text class="tip-text">审核通过后即可正式使用平台</text>
        </view>
      </view>

      <!-- Actions -->
      <view class="action-group">
        <button class="btn-login" @tap="goLogin">已有账号？去登录</button>
        <view class="support-row" @tap="contactSupport">
          <text class="support-icon">📞</text>
          <text class="support-text">如有疑问，联系客服：400-000-0000</text>
        </view>
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.page {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: #F5F6FA;
}

.step-bar {
  display: flex;
  justify-content: space-around;
  align-items: flex-start;
  background: #fff;
  padding: 24rpx 16rpx 16rpx;
}

.step-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex: 1;
  position: relative;
}

.step-circle {
  width: 56rpx;
  height: 56rpx;
  border-radius: 50%;
  background: #E5E5E5;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 8rpx;
  text { font-size: 22rpx; color: #999; font-weight: 600; }
  &.active { background: #4B7BEC; text { color: #fff; } }
  &.done { background: #20BF6B; text { color: #fff; } }
}

.step-label {
  font-size: 20rpx;
  color: #999;
  &.active { color: #4B7BEC; font-weight: 600; }
}

.step-line {
  position: absolute;
  top: 28rpx;
  right: -50%;
  width: 100%;
  height: 2rpx;
  background: #E5E5E5;
  &.done { background: #20BF6B; }
}

.content {
  padding: 48rpx 32rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.success-icon-wrap {
  width: 160rpx;
  height: 160rpx;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 32rpx;
}

.success-ring {
  position: absolute;
  border-radius: 50%;
  &.outer {
    width: 160rpx;
    height: 160rpx;
    background: #E8F8F0;
  }
  &.inner {
    width: 120rpx;
    height: 120rpx;
    background: #20BF6B;
    opacity: 0.15;
  }
}

.success-check {
  width: 96rpx;
  height: 96rpx;
  border-radius: 50%;
  background: #20BF6B;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1;
  text { font-size: 48rpx; color: #fff; font-weight: 700; }
}

.success-title {
  font-size: 44rpx;
  font-weight: 700;
  color: #1a1a1a;
  margin-bottom: 12rpx;
}

.success-sub {
  font-size: 28rpx;
  color: #666;
  margin-bottom: 48rpx;
}

.review-card {
  width: 100%;
  background: #fff;
  border-radius: 20rpx;
  padding: 8rpx 32rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.06);
}

.review-row {
  display: flex;
  align-items: center;
  padding: 24rpx 0;
  gap: 20rpx;
}

.review-icon { font-size: 40rpx; }

.review-info { flex: 1; }
.review-label { font-size: 24rpx; color: #999; display: block; margin-bottom: 4rpx; }
.review-value { font-size: 28rpx; color: #1a1a1a; font-weight: 500; display: block; }

.divider { height: 1rpx; background: #F0F0F0; }

.tips-card {
  width: 100%;
  background: #EFF3FF;
  border-radius: 16rpx;
  padding: 24rpx 28rpx;
  margin-bottom: 40rpx;
}

.tips-title {
  font-size: 26rpx;
  font-weight: 600;
  color: #4B7BEC;
  display: block;
  margin-bottom: 16rpx;
}

.tip-item {
  display: flex;
  gap: 12rpx;
  margin-bottom: 10rpx;
}

.tip-dot { font-size: 24rpx; color: #4B7BEC; margin-top: 2rpx; }
.tip-text { font-size: 24rpx; color: #4B7BEC; flex: 1; line-height: 1.6; }

.action-group { width: 100%; }

.btn-login {
  width: 100%;
  height: 96rpx;
  background: #4B7BEC;
  color: #fff;
  border-radius: 16rpx;
  font-size: 32rpx;
  font-weight: 600;
  border: none;
  margin-bottom: 24rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}

.support-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8rpx;
  padding: 16rpx;
  min-height: 88rpx;
}

.support-icon { font-size: 28rpx; }
.support-text { font-size: 26rpx; color: #666; }
</style>
