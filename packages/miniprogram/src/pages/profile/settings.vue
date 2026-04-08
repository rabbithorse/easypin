<template>
  <view class="page-container">
    <scroll-view scroll-y class="content-scroll">
      <!-- 账户安全 -->
      <view class="settings-group">
        <text class="settings-group__title">账户安全</text>
        <view class="settings-card">
          <view class="settings-item" @tap="handleChangePhone">
            <view class="settings-item__left">
              <text class="settings-item__icon">📱</text>
              <text class="settings-item__label">手机号</text>
            </view>
            <view class="settings-item__right">
              <text class="settings-item__value">{{ maskedPhone }}</text>
              <text class="settings-item__arrow">›</text>
            </view>
          </view>
          <view class="settings-item" @tap="handleChangePassword">
            <view class="settings-item__left">
              <text class="settings-item__icon">🔑</text>
              <text class="settings-item__label">修改密码</text>
            </view>
            <view class="settings-item__right">
              <text class="settings-item__arrow">›</text>
            </view>
          </view>
          <view class="settings-item" @tap="handleWechatBind">
            <view class="settings-item__left">
              <text class="settings-item__icon">💚</text>
              <text class="settings-item__label">微信绑定</text>
            </view>
            <view class="settings-item__right">
              <text class="settings-item__value settings-item__value--green">已绑定</text>
              <text class="settings-item__arrow">›</text>
            </view>
          </view>
        </view>
      </view>

      <!-- 隐私设置 -->
      <view class="settings-group">
        <text class="settings-group__title">隐私设置</text>
        <view class="settings-card">
          <view class="settings-item">
            <view class="settings-item__left">
              <text class="settings-item__icon">👁</text>
              <text class="settings-item__label">简历公开</text>
            </view>
            <view class="settings-item__right">
              <switch
                :checked="privacy.resumePublic"
                @change="(e) => updatePrivacy('resumePublic', e.detail.value)"
                color="#1677FF"
              />
            </view>
          </view>
          <view class="settings-item">
            <view class="settings-item__left">
              <text class="settings-item__icon">📍</text>
              <text class="settings-item__label">位置信息</text>
            </view>
            <view class="settings-item__right">
              <switch
                :checked="privacy.locationEnabled"
                @change="(e) => updatePrivacy('locationEnabled', e.detail.value)"
                color="#1677FF"
              />
            </view>
          </view>
          <view class="settings-item">
            <view class="settings-item__left">
              <text class="settings-item__icon">🔔</text>
              <text class="settings-item__label">接受推送通知</text>
            </view>
            <view class="settings-item__right">
              <switch
                :checked="privacy.pushEnabled"
                @change="(e) => updatePrivacy('pushEnabled', e.detail.value)"
                color="#1677FF"
              />
            </view>
          </view>
        </view>
      </view>

      <!-- 无障碍设置 -->
      <view class="settings-group">
        <text class="settings-group__title">无障碍设置</text>
        <view class="settings-card">
          <!-- 高对比度 -->
          <view class="settings-item">
            <view class="settings-item__left">
              <text class="settings-item__icon">🎨</text>
              <view class="settings-item__label-wrap">
                <text class="settings-item__label">高对比度模式</text>
                <text class="settings-item__sub">提升文字与背景的对比度</text>
              </view>
            </view>
            <view class="settings-item__right">
              <switch
                :checked="accessibility.highContrast"
                @change="(e) => updateA11y('highContrast', e.detail.value)"
                color="#1677FF"
              />
            </view>
          </view>

          <!-- 字体大小 -->
          <view class="settings-item settings-item--column">
            <view class="settings-item__row">
              <view class="settings-item__left">
                <text class="settings-item__icon">🔤</text>
                <view class="settings-item__label-wrap">
                  <text class="settings-item__label">字体大小</text>
                  <text class="settings-item__sub">当前：{{ fontSizeLabels[accessibility.fontSize] }}</text>
                </view>
              </view>
            </view>
            <view class="font-size-slider">
              <text class="font-size-slider__label small">小</text>
              <view class="font-size-options">
                <view
                  v-for="(label, val) in fontSizeLabels"
                  :key="val"
                  class="font-size-dot"
                  :class="{ active: accessibility.fontSize === Number(val) }"
                  @tap="updateA11y('fontSize', Number(val))"
                />
              </view>
              <text class="font-size-slider__label large">大</text>
            </view>
            <view class="font-size-preview">
              <text :style="{ fontSize: fontSizePreviewPx + 'px' }">
                求职平台无障碍预览文字
              </text>
            </view>
          </view>

          <!-- 语音朗读 -->
          <view class="settings-item">
            <view class="settings-item__left">
              <text class="settings-item__icon">🔊</text>
              <view class="settings-item__label-wrap">
                <text class="settings-item__label">语音朗读</text>
                <text class="settings-item__sub">朗读职位信息辅助使用</text>
              </view>
            </view>
            <view class="settings-item__right">
              <switch
                :checked="accessibility.voiceEnabled"
                @change="(e) => updateA11y('voiceEnabled', e.detail.value)"
                color="#1677FF"
              />
            </view>
          </view>

          <!-- 振动反馈 -->
          <view class="settings-item">
            <view class="settings-item__left">
              <text class="settings-item__icon">📳</text>
              <text class="settings-item__label">振动反馈</text>
            </view>
            <view class="settings-item__right">
              <switch
                :checked="accessibility.vibrationEnabled"
                @change="(e) => updateA11y('vibrationEnabled', e.detail.value)"
                color="#1677FF"
              />
            </view>
          </view>
        </view>
      </view>

      <!-- 关于 -->
      <view class="settings-group">
        <text class="settings-group__title">关于</text>
        <view class="settings-card">
          <view class="settings-item" @tap="handleAbout">
            <view class="settings-item__left">
              <text class="settings-item__icon">ℹ️</text>
              <text class="settings-item__label">关于EasyPin</text>
            </view>
            <view class="settings-item__right">
              <text class="settings-item__value">v1.0.0</text>
              <text class="settings-item__arrow">›</text>
            </view>
          </view>
          <view class="settings-item" @tap="handlePrivacyPolicy">
            <view class="settings-item__left">
              <text class="settings-item__icon">📄</text>
              <text class="settings-item__label">隐私政策</text>
            </view>
            <view class="settings-item__right">
              <text class="settings-item__arrow">›</text>
            </view>
          </view>
          <view class="settings-item" @tap="handleUserAgreement">
            <view class="settings-item__left">
              <text class="settings-item__icon">📋</text>
              <text class="settings-item__label">用户服务协议</text>
            </view>
            <view class="settings-item__right">
              <text class="settings-item__arrow">›</text>
            </view>
          </view>
          <view class="settings-item" @tap="handleFeedback">
            <view class="settings-item__left">
              <text class="settings-item__icon">💬</text>
              <text class="settings-item__label">意见反馈</text>
            </view>
            <view class="settings-item__right">
              <text class="settings-item__arrow">›</text>
            </view>
          </view>
        </view>
      </view>

      <!-- 账号注销 -->
      <view class="danger-zone">
        <text class="danger-zone__btn" @tap="handleDeleteAccount">申请注销账号</text>
      </view>

      <view style="height: 60rpx;" />
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { reactive, computed } from "vue";
import { useAuthStore } from "@/store/auth";

const authStore = useAuthStore();

const maskedPhone = computed(() => {
  const phone = authStore.userInfo?.phone || "";
  if (phone.length < 11) return phone || "未绑定";
  return `${phone.slice(0, 3)}****${phone.slice(-4)}`;
});

const privacy = reactive({
  resumePublic: true,
  locationEnabled: true,
  pushEnabled: true,
});

const accessibility = reactive({
  highContrast: false,
  fontSize: 1,       // 0=小 1=中 2=大 3=特大
  voiceEnabled: false,
  vibrationEnabled: true,
});

const fontSizeLabels: Record<number, string> = {
  0: "小",
  1: "标准",
  2: "大",
  3: "特大",
};

const fontSizePreviewPx = computed(() => {
  const map: Record<number, number> = { 0: 12, 1: 14, 2: 16, 3: 18 };
  return map[accessibility.fontSize] || 14;
});

function updatePrivacy(key: keyof typeof privacy, value: boolean) {
  privacy[key] = value;
  uni.setStorageSync(`privacy_${key}`, value);
}

function updateA11y(key: keyof typeof accessibility, value: boolean | number) {
  (accessibility as Record<string, boolean | number>)[key] = value;
  uni.setStorageSync(`a11y_${key}`, value);

  if (key === "highContrast") {
    uni.showToast({
      title: value ? "已开启高对比度" : "已关闭高对比度",
      icon: "none",
    });
  }
}

function handleChangePhone() {
  uni.showToast({ title: "修改手机号功能开发中", icon: "none" });
}

function handleChangePassword() {
  uni.showToast({ title: "修改密码功能开发中", icon: "none" });
}

function handleWechatBind() {
  uni.showToast({ title: "微信绑定管理", icon: "none" });
}

function handleAbout() {
  uni.showModal({
    title: "关于 EasyPin",
    content: "EasyPin 残疾人求职平台 v1.0.0\n\n为残疾朋友提供平等就业机会，让每个人都能找到适合自己的工作。",
    showCancel: false,
  });
}

function handlePrivacyPolicy() {
  uni.showToast({ title: "隐私政策页面开发中", icon: "none" });
}

function handleUserAgreement() {
  uni.showToast({ title: "用户协议页面开发中", icon: "none" });
}

function handleFeedback() {
  uni.showToast({ title: "意见反馈功能开发中", icon: "none" });
}

function handleDeleteAccount() {
  uni.showModal({
    title: "注销账号",
    content: "注销后账号数据将不可恢复，确定要申请注销吗？",
    confirmColor: "#ff4d4f",
    confirmText: "申请注销",
    success: (res) => {
      if (res.confirm) {
        uni.showToast({ title: "注销申请已提交，客服将联系您", icon: "none", duration: 3000 });
      }
    },
  });
}
</script>

<style lang="scss" scoped>
.page-container {
  height: 100vh;
  background: #f5f5f5;
}

.content-scroll {
  height: 100%;
}

.settings-group {
  margin: 24rpx;

  &__title {
    display: block;
    font-size: 24rpx;
    color: #999;
    margin-bottom: 12rpx;
    padding-left: 8rpx;
  }
}

.settings-card {
  background: #fff;
  border-radius: 16rpx;
  overflow: hidden;
}

.settings-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 28rpx 32rpx;
  border-bottom: 1rpx solid #f5f5f5;

  &:last-child {
    border-bottom: none;
  }

  &--column {
    flex-direction: column;
    align-items: stretch;
  }

  &__row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
  }

  &__left {
    display: flex;
    align-items: center;
    gap: 20rpx;
    flex: 1;
  }

  &__icon {
    font-size: 36rpx;
    width: 48rpx;
    text-align: center;
    flex-shrink: 0;
  }

  &__label {
    font-size: 28rpx;
    color: #333;
  }

  &__label-wrap {
    display: flex;
    flex-direction: column;
    gap: 4rpx;
  }

  &__sub {
    font-size: 22rpx;
    color: #999;
  }

  &__right {
    display: flex;
    align-items: center;
    gap: 8rpx;
  }

  &__value {
    font-size: 26rpx;
    color: #999;

    &--green {
      color: #52c41a;
    }
  }

  &__arrow {
    font-size: 36rpx;
    color: #ccc;
  }
}

.font-size-slider {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 20rpx 0 8rpx;

  &__label {
    font-size: 22rpx;
    color: #999;
    width: 32rpx;
    text-align: center;

    &.large {
      font-size: 28rpx;
    }
  }
}

.font-size-options {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  position: relative;

  &::before {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    height: 4rpx;
    background: #f0f0f0;
    border-radius: 2rpx;
    z-index: 0;
  }
}

.font-size-dot {
  width: 32rpx;
  height: 32rpx;
  border-radius: 50%;
  background: #e0e0e0;
  border: 4rpx solid #fff;
  box-shadow: 0 0 0 2rpx #e0e0e0;
  position: relative;
  z-index: 1;

  &.active {
    background: #1677ff;
    box-shadow: 0 0 0 2rpx #1677ff;
  }
}

.font-size-preview {
  padding: 16rpx 0;
  border-top: 1rpx solid #f5f5f5;

  text {
    color: #333;
  }
}

.danger-zone {
  padding: 0 24rpx 40rpx;
  text-align: center;

  &__btn {
    font-size: 28rpx;
    color: #ff4d4f;
    text-decoration: underline;
  }
}
</style>
