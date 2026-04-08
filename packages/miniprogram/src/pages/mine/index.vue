<template>
  <view class="page-container">
    <scroll-view scroll-y class="content-scroll">
      <!-- 用户信息卡片 -->
      <view class="user-card" v-if="isLoggedIn">
        <view class="user-card__bg" />
        <view class="user-card__content">
          <view class="user-card__avatar-wrap">
            <image
              v-if="userInfo?.avatar"
              :src="userInfo.avatar"
              mode="aspectFill"
              class="user-card__avatar"
            />
            <view v-else class="user-card__avatar-placeholder">
              <text class="user-card__avatar-text">
                {{ userInfo?.realName?.charAt(0) || userInfo?.nickname?.charAt(0) || '我' }}
              </text>
            </view>
          </view>
          <view class="user-card__info">
            <text class="user-card__name">
              {{ userInfo?.realName || userInfo?.nickname || '未设置姓名' }}
            </text>
            <text class="user-card__phone">{{ maskPhone(userInfo?.phone || '') }}</text>
            <!-- 审核状态徽章 -->
            <view class="user-card__badge" :class="`badge--${userInfo?.reviewStatus}`">
              <text class="user-card__badge-text">{{ reviewStatusText }}</text>
            </view>
          </view>
          <!-- 简历完整度 -->
          <view class="user-card__completeness">
            <text class="user-card__comp-num">{{ userInfo?.profileCompleteness || 0 }}%</text>
            <text class="user-card__comp-label">简历完整度</text>
          </view>
        </view>

        <!-- 简历完整度进度条 -->
        <view class="completeness-bar">
          <view
            class="completeness-bar__fill"
            :style="{ width: `${userInfo?.profileCompleteness || 0}%` }"
          />
        </view>
        <text class="completeness-tip" v-if="(userInfo?.profileCompleteness || 0) < 100">
          完善简历可提升求职成功率 →
        </text>
      </view>

      <!-- 未登录状态 -->
      <view class="login-prompt" v-else @tap="handleGoLogin">
        <view class="login-prompt__avatar">
          <text class="login-prompt__avatar-text">?</text>
        </view>
        <view class="login-prompt__text-wrap">
          <text class="login-prompt__title">点击登录/注册</text>
          <text class="login-prompt__hint">登录后可查看简历和求职记录</text>
        </view>
        <text class="login-prompt__arrow">›</text>
      </view>

      <!-- 数据统计 -->
      <view class="stats-card" v-if="isLoggedIn">
        <view
          v-for="item in statsItems"
          :key="item.label"
          class="stats-item"
          @tap="item.onTap()"
        >
          <text class="stats-item__num">{{ item.value }}</text>
          <text class="stats-item__label">{{ item.label }}</text>
        </view>
      </view>

      <!-- 功能菜单列表 -->
      <view class="menu-card">
        <view
          v-for="menu in menuItems"
          :key="menu.title"
          class="menu-item"
          @tap="menu.onTap()"
        >
          <view class="menu-item__left">
            <text class="menu-item__icon">{{ menu.icon }}</text>
            <text class="menu-item__title">{{ menu.title }}</text>
          </view>
          <view class="menu-item__right">
            <view v-if="menu.badge" class="menu-item__badge">
              <text>{{ menu.badge }}</text>
            </view>
            <text class="menu-item__arrow">›</text>
          </view>
        </view>
      </view>

      <!-- 登出 -->
      <view class="logout-btn" v-if="isLoggedIn" @tap="handleLogout">
        <text class="logout-btn__text">退出登录</text>
      </view>

      <view style="height: 40rpx;" />
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { onShow } from "@dcloudio/uni-app";
import { useAuthStore } from "@/store/auth";

const authStore = useAuthStore();
const isLoggedIn = computed(() => authStore.isLoggedIn);
const userInfo = computed(() => authStore.userInfo);

const stats = ref({ applications: 0, views: 0, interviews: 0 });

const reviewStatusText = computed(() => {
  const map: Record<string, string> = {
    approved: "审核通过",
    pending: "审核中",
    rejected: "审核未通过",
    none: "未提交审核",
  };
  return map[userInfo.value?.reviewStatus || "none"] || "";
});

const statsItems = computed(() => [
  {
    label: "投递",
    value: stats.value.applications,
    onTap: () => uni.navigateTo({ url: "/pages/profile/applications" }),
  },
  {
    label: "被查看",
    value: stats.value.views,
    onTap: () => {},
  },
  {
    label: "面试",
    value: stats.value.interviews,
    onTap: () => uni.navigateTo({ url: "/pages/messages/index" }),
  },
]);

const menuItems = computed(() => [
  {
    icon: "📝",
    title: "我的简历",
    badge: null,
    onTap: () => uni.navigateTo({ url: "/pages/profile/resume" }),
  },
  {
    icon: "📨",
    title: "投递记录",
    badge: null,
    onTap: () => uni.navigateTo({ url: "/pages/profile/applications" }),
  },
  {
    icon: "⭐",
    title: "收藏职位",
    badge: null,
    onTap: () => uni.navigateTo({ url: "/pages/profile/favorites" }),
  },
  {
    icon: "⚙️",
    title: "设置",
    badge: null,
    onTap: () => uni.navigateTo({ url: "/pages/profile/settings" }),
  },
]);

function maskPhone(phone: string): string {
  if (!phone || phone.length < 11) return phone;
  return `${phone.slice(0, 3)}****${phone.slice(-4)}`;
}

function handleGoLogin() {
  uni.navigateTo({ url: "/pages/login/index" });
}

function handleLogout() {
  uni.showModal({
    title: "退出登录",
    content: "确定要退出当前账号吗？",
    success: (res) => {
      if (res.confirm) {
        authStore.logout();
      }
    },
  });
}

onShow(() => {
  // 刷新用户信息
});
</script>

<style lang="scss" scoped>
.page-container {
  height: 100vh;
  background: #f5f5f5;
}

.content-scroll {
  height: 100%;
}

.user-card {
  background: #1677ff;
  padding: 40rpx 32rpx 48rpx;
  position: relative;
  overflow: hidden;
  margin-bottom: 0;

  &__bg {
    position: absolute;
    top: -80rpx;
    right: -80rpx;
    width: 400rpx;
    height: 400rpx;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.08);
  }

  &__content {
    display: flex;
    align-items: center;
    gap: 24rpx;
    margin-bottom: 24rpx;
  }

  &__avatar-wrap {
    flex-shrink: 0;
  }

  &__avatar {
    width: 120rpx;
    height: 120rpx;
    border-radius: 60rpx;
    border: 4rpx solid rgba(255, 255, 255, 0.5);
  }

  &__avatar-placeholder {
    width: 120rpx;
    height: 120rpx;
    border-radius: 60rpx;
    background: rgba(255, 255, 255, 0.2);
    border: 4rpx solid rgba(255, 255, 255, 0.5);
    display: flex;
    align-items: center;
    justify-content: center;
  }

  &__avatar-text {
    font-size: 48rpx;
    font-weight: 700;
    color: #fff;
  }

  &__info {
    flex: 1;
    min-width: 0;
  }

  &__name {
    display: block;
    font-size: 36rpx;
    font-weight: 700;
    color: #fff;
    margin-bottom: 8rpx;
  }

  &__phone {
    display: block;
    font-size: 26rpx;
    color: rgba(255, 255, 255, 0.75);
    margin-bottom: 12rpx;
  }

  &__badge {
    display: inline-block;
    padding: 6rpx 16rpx;
    border-radius: 32rpx;
    font-size: 22rpx;

    &.badge--approved {
      background: rgba(82, 196, 26, 0.25);
    }
    &.badge--pending {
      background: rgba(250, 173, 20, 0.25);
    }
    &.badge--rejected {
      background: rgba(255, 77, 79, 0.25);
    }
    &.badge--none {
      background: rgba(255, 255, 255, 0.15);
    }
  }

  &__badge-text {
    font-size: 22rpx;
    color: #fff;
  }

  &__completeness {
    text-align: center;
    flex-shrink: 0;
  }

  &__comp-num {
    display: block;
    font-size: 36rpx;
    font-weight: 700;
    color: #fff;
  }

  &__comp-label {
    display: block;
    font-size: 20rpx;
    color: rgba(255, 255, 255, 0.75);
  }
}

.completeness-bar {
  height: 8rpx;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 4rpx;
  overflow: hidden;
  margin-bottom: 12rpx;

  &__fill {
    height: 100%;
    background: #ffffff;
    border-radius: 4rpx;
    transition: width 0.3s ease;
  }
}

.completeness-tip {
  font-size: 22rpx;
  color: rgba(255, 255, 255, 0.85);
  display: block;
}

.login-prompt {
  background: #1677ff;
  padding: 48rpx 32rpx;
  display: flex;
  align-items: center;
  gap: 24rpx;

  &__avatar {
    width: 120rpx;
    height: 120rpx;
    border-radius: 60rpx;
    background: rgba(255, 255, 255, 0.2);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  &__avatar-text {
    font-size: 56rpx;
    font-weight: 700;
    color: rgba(255, 255, 255, 0.5);
  }

  &__text-wrap {
    flex: 1;
  }

  &__title {
    display: block;
    font-size: 36rpx;
    font-weight: 700;
    color: #fff;
    margin-bottom: 8rpx;
  }

  &__hint {
    display: block;
    font-size: 26rpx;
    color: rgba(255, 255, 255, 0.75);
  }

  &__arrow {
    font-size: 48rpx;
    color: rgba(255, 255, 255, 0.7);
  }
}

.stats-card {
  display: flex;
  background: #fff;
  padding: 32rpx 0;
  border-bottom: 1rpx solid #f0f0f0;
}

.stats-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8rpx;
  border-right: 1rpx solid #f0f0f0;

  &:last-child {
    border-right: none;
  }

  &__num {
    font-size: 44rpx;
    font-weight: 700;
    color: #1677ff;
  }

  &__label {
    font-size: 24rpx;
    color: #999;
  }
}

.menu-card {
  background: #fff;
  border-radius: 16rpx;
  margin: 24rpx;
  overflow: hidden;
}

.menu-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 32rpx;
  border-bottom: 1rpx solid #f5f5f5;

  &:last-child {
    border-bottom: none;
  }

  &__left {
    display: flex;
    align-items: center;
    gap: 20rpx;
  }

  &__icon {
    font-size: 40rpx;
    width: 48rpx;
    text-align: center;
  }

  &__title {
    font-size: 30rpx;
    color: #333;
  }

  &__right {
    display: flex;
    align-items: center;
    gap: 12rpx;
  }

  &__badge {
    background: #ff4d4f;
    border-radius: 20rpx;
    padding: 4rpx 12rpx;
    min-width: 36rpx;
    text-align: center;

    text {
      font-size: 20rpx;
      color: #fff;
    }
  }

  &__arrow {
    font-size: 36rpx;
    color: #cccccc;
  }
}

.logout-btn {
  margin: 0 24rpx 24rpx;
  height: 96rpx;
  background: #fff;
  border-radius: 48rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2rpx solid #ff4d4f;

  &__text {
    font-size: 30rpx;
    color: #ff4d4f;
    font-weight: 600;
  }
}
</style>
