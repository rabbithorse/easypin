<template>
  <layout />
</template>

<script setup lang="ts">
import { onLaunch, onShow, onHide } from "@dcloudio/uni-app";
import { useAuthStore } from "@/store/auth";

const authStore = useAuthStore();

onLaunch(() => {
  // 初始化：从本地存储恢复登录状态
  authStore.initFromStorage();
});

onShow(() => {
  console.log("App Show");
});

onHide(() => {
  console.log("App Hide");
});
</script>

<style lang="scss">
/* 全局样式重置 */
page {
  background-color: #f5f5f5;
  font-size: 28rpx;
  color: #333333;
  line-height: 1.5;
}

/* 通用容器 */
.page-container {
  min-height: 100vh;
  padding-bottom: 40rpx;
}

/* 通用卡片 */
.card {
  background-color: #ffffff;
  border-radius: 16rpx;
  padding: 32rpx;
  margin: 24rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.06);
}

/* 通用按钮 */
.btn-primary {
  background-color: #1677FF;
  color: #ffffff;
  border-radius: 48rpx;
  height: 88rpx;
  line-height: 88rpx;
  text-align: center;
  font-size: 32rpx;
  font-weight: 600;
  border: none;

  &::after {
    border: none;
  }
}

.btn-outline {
  background-color: transparent;
  color: #1677FF;
  border: 2rpx solid #1677FF;
  border-radius: 48rpx;
  height: 88rpx;
  line-height: 88rpx;
  text-align: center;
  font-size: 32rpx;
  font-weight: 600;

  &::after {
    border: none;
  }
}

/* 分割线 */
.divider {
  height: 1rpx;
  background-color: #f0f0f0;
  margin: 24rpx 0;
}

/* 无障碍辅助 */
.sr-only {
  position: absolute;
  width: 1rpx;
  height: 1rpx;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
}
</style>
