<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useAuthStore } from '../../stores/auth'

const authStore = useAuthStore()

const phone = ref('')
const password = ref('')

onMounted(() => {
  const saved = uni.getStorageSync('last_login_phone')
  if (saved) phone.value = saved
})
const showPassword = ref(false)
const loading = ref(false)
const errorMsg = ref('')

function validateForm(): boolean {
  if (!phone.value) {
    errorMsg.value = '请输入手机号'
    return false
  }
  if (!/^1[3-9]\d{9}$/.test(phone.value)) {
    errorMsg.value = '手机号格式不正确'
    return false
  }
  if (!password.value) {
    errorMsg.value = '请输入密码'
    return false
  }
  if (password.value.length < 6) {
    errorMsg.value = '密码至少6位'
    return false
  }
  errorMsg.value = ''
  return true
}

async function handleLogin() {
  if (!validateForm()) return
  loading.value = true
  errorMsg.value = ''
  try {
    const res = await authStore.login(phone.value, password.value)
    uni.setStorageSync('last_login_phone', phone.value)
    const user = authStore.user
    if (user?.status === 'PENDING') {
      uni.reLaunch({ url: '/pages/register/pending' })
    } else {
      uni.switchTab({ url: '/pages/home/index' })
    }
  } catch (e: any) {
    errorMsg.value = e?.message || '登录失败，请检查账号密码'
  } finally {
    loading.value = false
  }
}

function goRegister() {
  uni.navigateTo({ url: '/pages/register/basic-info' })
}
</script>

<template>
  <view class="page">
    <!-- Brand header -->
    <view class="brand-header">
      <view class="logo-wrap">
        <image src="/static/logo.png" class="logo-img" mode="aspectFit" />
      </view>
      <text class="brand-name">赢迪助聘</text>
      <text class="brand-slogan">残疾人求职平台，让就业更简单</text>
    </view>

    <!-- Login form -->
    <view class="form-card">
      <view class="form-title">登录</view>

      <view class="field-group">
        <text class="field-label">手机号</text>
        <view class="input-wrap">
          <input
            v-model="phone"
            class="field-input"
            type="text"
            placeholder="请输入手机号"
            placeholder-class="input-placeholder"
            maxlength="11"
            @input="errorMsg = ''"
          />
        </view>
      </view>

      <view class="field-group">
        <text class="field-label">密码</text>
        <view class="input-wrap pw-wrap">
          <input
            v-model="password"
            class="field-input"
            :password="!showPassword"
            placeholder="请输入密码"
            placeholder-class="input-placeholder"
            @input="errorMsg = ''"
          />
          <text class="eye-btn" @tap="showPassword = !showPassword">
            {{ showPassword ? '隐藏' : '显示' }}
          </text>
        </view>
      </view>

      <view v-if="errorMsg" class="error-msg">
        <text>{{ errorMsg }}</text>
      </view>

      <button
        class="btn-login"
        :disabled="loading"
        @tap="handleLogin"
      >
        <text v-if="loading">登录中...</text>
        <text v-else>登 录</text>
      </button>

      <view class="footer-links">
        <text class="link-text">还没有账号？</text>
        <text class="link-btn" @tap="goRegister">立即注册</text>
      </view>
    </view>

    <!-- Accessibility note -->
    <view class="a11y-note">
      <text class="a11y-note-text">本平台专为残疾人求职者设计，提供无障碍支持</text>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.page {
  min-height: 100vh;
  background: linear-gradient(160deg, #EFF3FF 0%, #F5F6FA 40%);
  padding: 80rpx 40rpx 40rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.brand-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 60rpx;
}

.logo-wrap {
  width: 270rpx;
  height: 145rpx;
  margin-bottom: 32rpx;
}

.logo-img {
  width: 270rpx;
  height: 145rpx;
}

.brand-name {
  font-size: 48rpx;
  font-weight: 700;
  color: #1a1a1a;
  margin-bottom: 12rpx;
}

.brand-slogan {
  font-size: 26rpx;
  color: #666;
  text-align: center;
}

.form-card {
  width: 100%;
  background: #fff;
  border-radius: 24rpx;
  padding: 40rpx 32rpx;
  box-shadow: 0 4rpx 24rpx rgba(0,0,0,0.08);
}

.form-title {
  font-size: 36rpx;
  font-weight: 700;
  color: #1a1a1a;
  margin-bottom: 36rpx;
}

.field-group {
  margin-bottom: 28rpx;
}

.field-label {
  font-size: 26rpx;
  color: #555;
  display: block;
  margin-bottom: 12rpx;
  font-weight: 500;
}

.input-wrap {
  border: 2rpx solid #E5E5E5;
  border-radius: 12rpx;
  overflow: hidden;
  background: #FAFAFA;
}

.pw-wrap {
  display: flex;
  align-items: center;
}

.field-input {
  height: 88rpx;
  padding: 0 24rpx;
  font-size: 28rpx;
  color: #1a1a1a;
  flex: 1;
}

.input-placeholder {
  color: #bbb;
}

.eye-btn {
  padding: 0 24rpx;
  font-size: 24rpx;
  color: #4B7BEC;
  min-height: 88rpx;
  display: flex;
  align-items: center;
  white-space: nowrap;
}

.error-msg {
  background: #FFF0F1;
  border-radius: 8rpx;
  padding: 16rpx 20rpx;
  margin-bottom: 20rpx;

  text {
    font-size: 26rpx;
    color: #FC5C65;
  }
}

.btn-login {
  width: 100%;
  height: 96rpx;
  background: #4B7BEC;
  color: #fff;
  border-radius: 16rpx;
  font-size: 32rpx;
  font-weight: 600;
  border: none;
  margin-top: 8rpx;
  display: flex;
  align-items: center;
  justify-content: center;

  &[disabled] {
    opacity: 0.6;
  }
}

.footer-links {
  display: flex;
  justify-content: center;
  align-items: center;
  margin-top: 24rpx;
}

.link-text {
  font-size: 26rpx;
  color: #999;
}

.link-btn {
  font-size: 26rpx;
  color: #4B7BEC;
  font-weight: 500;
  padding: 8rpx;
  min-height: 88rpx;
  display: inline-flex;
  align-items: center;
}

.a11y-note {
  margin-top: 40rpx;
  padding: 20rpx;
}

.a11y-note-text {
  font-size: 22rpx;
  color: #aaa;
  text-align: center;
}
</style>
