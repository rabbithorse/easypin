<template>
  <view class="login-page">
    <!-- Logo & 标题 -->
    <view class="login-page__hero">
      <view class="login-page__logo-wrap">
        <text class="login-page__logo-text">EP</text>
      </view>
      <text class="login-page__brand">EasyPin求职</text>
      <text class="login-page__slogan">无障碍求职，平等就业机会</text>
    </view>

    <!-- 登录表单 -->
    <view class="login-page__form card">
      <!-- 手机号 -->
      <view class="form-item">
        <text class="form-item__label">手机号</text>
        <input
          class="form-item__input"
          type="number"
          maxlength="11"
          placeholder="请输入手机号"
          placeholder-class="placeholder"
          v-model="phone"
        />
      </view>
      <view class="divider" />

      <!-- 密码 -->
      <view class="form-item">
        <text class="form-item__label">密码</text>
        <input
          class="form-item__input"
          :type="showPassword ? 'text' : 'password'"
          placeholder="请输入密码"
          placeholder-class="placeholder"
          v-model="password"
        />
        <text class="form-item__eye" @tap="showPassword = !showPassword">
          {{ showPassword ? '🙈' : '👁' }}
        </text>
      </view>

      <!-- 忘记密码 -->
      <view class="login-page__forgot">
        <text class="login-page__forgot-text" @tap="handleForgotPassword">忘记密码？</text>
      </view>

      <!-- 登录按钮 -->
      <button class="btn-primary login-page__submit-btn" @tap="handleLogin" :loading="isLoading">
        登录
      </button>

      <!-- 分隔线 -->
      <view class="login-page__separator">
        <view class="login-page__sep-line" />
        <text class="login-page__sep-text">或</text>
        <view class="login-page__sep-line" />
      </view>

      <!-- 微信一键登录 -->
      <button
        class="login-page__wechat-btn"
        open-type="getPhoneNumber"
        @tap="handleWechatLogin"
      >
        <text class="login-page__wechat-icon">微信</text>
        <text>微信一键登录</text>
      </button>
    </view>

    <!-- 注册入口 -->
    <view class="login-page__register">
      <text class="login-page__register-hint">还没有账号？</text>
      <text class="login-page__register-link" @tap="handleGoRegister">立即注册</text>
    </view>

    <!-- 用户协议 -->
    <view class="login-page__agreement">
      <text class="login-page__agreement-text">
        登录即表示同意
        <text class="login-page__agreement-link">《用户服务协议》</text>
        和
        <text class="login-page__agreement-link">《隐私政策》</text>
      </text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { loginByPassword, loginByWechat } from "@/api/auth";
import { useAuthStore } from "@/store/auth";

const authStore = useAuthStore();

const phone = ref("");
const password = ref("");
const showPassword = ref(false);
const isLoading = ref(false);

async function handleLogin() {
  if (!phone.value || phone.value.length !== 11) {
    uni.showToast({ title: "请输入正确的手机号", icon: "none" });
    return;
  }
  if (!password.value) {
    uni.showToast({ title: "请输入密码", icon: "none" });
    return;
  }

  isLoading.value = true;
  try {
    const result = await loginByPassword({
      phone: phone.value,
      password: password.value,
    });
    authStore.setAuth(result.token, result.userInfo);

    // 根据审核状态跳转
    if (result.userInfo.reviewStatus === "approved") {
      uni.switchTab({ url: "/pages/home/index" });
    } else if (result.userInfo.reviewStatus === "pending") {
      uni.redirectTo({ url: "/pages/register/pending" });
    } else {
      uni.redirectTo({ url: "/pages/register/basic-info" });
    }
  } finally {
    isLoading.value = false;
  }
}

function handleWechatLogin() {
  uni.login({
    provider: "weixin",
    success: async (loginRes) => {
      try {
        const result = await loginByWechat({ code: loginRes.code });
        authStore.setAuth(result.token, result.userInfo);
        if (result.userInfo.reviewStatus === "approved") {
          uni.switchTab({ url: "/pages/home/index" });
        } else {
          uni.redirectTo({ url: "/pages/register/basic-info" });
        }
      } catch (e) {
        console.error(e);
      }
    },
    fail: () => {
      uni.showToast({ title: "微信授权失败", icon: "none" });
    },
  });
}

function handleGoRegister() {
  uni.navigateTo({ url: "/pages/register/basic-info" });
}

function handleForgotPassword() {
  uni.showToast({ title: "请联系客服重置密码", icon: "none" });
}
</script>

<style lang="scss" scoped>
.login-page {
  min-height: 100vh;
  background: linear-gradient(180deg, #1677ff 0%, #4096ff 30%, #f5f5f5 30%);
  padding: 0 40rpx 60rpx;

  &__hero {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 80rpx 0 60rpx;
  }

  &__logo-wrap {
    width: 120rpx;
    height: 120rpx;
    background: #ffffff;
    border-radius: 32rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 24rpx;
    box-shadow: 0 8rpx 32rpx rgba(0, 0, 0, 0.2);
  }

  &__logo-text {
    font-size: 48rpx;
    font-weight: 800;
    color: #1677ff;
  }

  &__brand {
    font-size: 40rpx;
    font-weight: 700;
    color: #ffffff;
    margin-bottom: 12rpx;
  }

  &__slogan {
    font-size: 26rpx;
    color: rgba(255, 255, 255, 0.85);
  }

  &__form {
    background: #ffffff;
    border-radius: 24rpx;
    padding: 48rpx 40rpx;
    box-shadow: 0 8rpx 40rpx rgba(0, 0, 0, 0.1);
  }

  &__forgot {
    text-align: right;
    margin-bottom: 40rpx;
  }

  &__forgot-text {
    font-size: 26rpx;
    color: #1677ff;
  }

  &__submit-btn {
    width: 100%;
    height: 96rpx;
    line-height: 96rpx;
    font-size: 32rpx;
    background: #1677ff;
    color: #fff;
    border-radius: 48rpx;
    margin-bottom: 32rpx;
  }

  &__separator {
    display: flex;
    align-items: center;
    margin: 32rpx 0;
  }

  &__sep-line {
    flex: 1;
    height: 1rpx;
    background: #eeeeee;
  }

  &__sep-text {
    font-size: 24rpx;
    color: #999999;
    padding: 0 24rpx;
  }

  &__wechat-btn {
    width: 100%;
    height: 96rpx;
    line-height: 96rpx;
    font-size: 32rpx;
    background: #07c160;
    color: #ffffff;
    border-radius: 48rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 16rpx;
    border: none;

    &::after {
      border: none;
    }
  }

  &__wechat-icon {
    font-size: 32rpx;
    font-weight: 700;
    background: #fff;
    color: #07c160;
    border-radius: 50%;
    width: 48rpx;
    height: 48rpx;
    line-height: 48rpx;
    text-align: center;
    font-size: 20rpx;
  }

  &__register {
    display: flex;
    justify-content: center;
    align-items: center;
    margin-top: 40rpx;
    gap: 8rpx;
  }

  &__register-hint {
    font-size: 28rpx;
    color: #666666;
  }

  &__register-link {
    font-size: 28rpx;
    color: #1677ff;
    font-weight: 600;
  }

  &__agreement {
    margin-top: 48rpx;
    text-align: center;
  }

  &__agreement-text {
    font-size: 22rpx;
    color: #999999;
  }

  &__agreement-link {
    color: #1677ff;
  }
}

.form-item {
  display: flex;
  align-items: center;
  padding: 20rpx 0;

  &__label {
    font-size: 28rpx;
    color: #333333;
    width: 120rpx;
    flex-shrink: 0;
  }

  &__input {
    flex: 1;
    font-size: 28rpx;
    color: #333333;
    height: 60rpx;
  }

  &__eye {
    font-size: 32rpx;
    padding: 8rpx;
  }
}

.placeholder {
  color: #cccccc;
  font-size: 28rpx;
}
</style>
