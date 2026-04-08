<template>
  <view class="page-container">
    <!-- 状态筛选 Tab -->
    <scroll-view scroll-x class="status-tabs">
      <view class="status-tabs__inner">
        <view
          v-for="tab in statusTabs"
          :key="tab.key"
          class="status-tab"
          :class="{ active: activeStatus === tab.key }"
          @tap="switchStatus(tab.key)"
        >
          <text>{{ tab.label }}</text>
        </view>
      </view>
    </scroll-view>

    <!-- 投递列表 -->
    <scroll-view
      scroll-y
      class="list-scroll"
      @scrolltolower="loadMore"
    >
      <view v-if="applications.length === 0 && !isLoading" class="empty-state">
        <text class="empty-state__icon">📨</text>
        <text class="empty-state__text">暂无投递记录</text>
        <button class="empty-state__btn" @tap="goBrowseJobs">去浏览职位</button>
      </view>

      <view v-else class="app-list">
        <view
          v-for="app in applications"
          :key="app.id"
          class="app-item"
          @tap="handleTap(app)"
        >
          <view class="app-item__header">
            <image
              v-if="app.companyLogo"
              :src="app.companyLogo"
              mode="aspectFill"
              class="app-item__logo"
            />
            <view v-else class="app-item__logo-placeholder">
              <text>{{ app.company?.charAt(0) }}</text>
            </view>
            <view class="app-item__info">
              <text class="app-item__job-title">{{ app.jobTitle }}</text>
              <text class="app-item__company">{{ app.company }}</text>
            </view>
            <view class="app-item__status" :class="`status-${app.status}`">
              <text class="app-item__status-text">{{ statusText(app.status) }}</text>
            </view>
          </view>

          <view class="app-item__meta">
            <text class="app-item__salary">{{ app.salary }}</text>
            <text class="app-item__dot">·</text>
            <text class="app-item__city">{{ app.city }}</text>
            <text class="app-item__dot">·</text>
            <text class="app-item__date">投递于 {{ formatDate(app.appliedAt) }}</text>
          </view>

          <!-- 操作按钮 -->
          <view class="app-item__actions">
            <view
              v-if="app.status === 'interviewing'"
              class="action-btn action-btn--primary"
              @tap.stop="handleViewInterview(app)"
            >
              <text>查看面试详情</text>
            </view>
            <view
              v-if="app.status === 'submitted' || app.status === 'viewed'"
              class="action-btn action-btn--secondary"
              @tap.stop="handleWithdraw(app)"
            >
              <text>撤回投递</text>
            </view>
            <view
              class="action-btn action-btn--chat"
              @tap.stop="handleChat(app)"
            >
              <text>联系HR</text>
            </view>
          </view>
        </view>

        <view v-if="isLoadingMore" class="load-more">
          <text>加载中...</text>
        </view>
        <view v-else-if="noMore && applications.length > 0" class="load-more">
          <text>已显示全部记录</text>
        </view>
      </view>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from "vue";
import { onShow } from "@dcloudio/uni-app";
import { getApplications, withdrawApplication } from "@/api/applications";
import type { Application, ApplicationStatus } from "@/api/applications";

const statusTabs = [
  { key: "all", label: "全部" },
  { key: "submitted", label: "已投递" },
  { key: "viewed", label: "已查看" },
  { key: "interviewing", label: "面试中" },
  { key: "offered", label: "已录用" },
  { key: "rejected", label: "未通过" },
];

const activeStatus = ref<ApplicationStatus | "all">("all");
const applications = ref<Application[]>([]);
const isLoading = ref(false);
const isLoadingMore = ref(false);
const noMore = ref(false);
const page = ref(1);

async function loadApplications(reset = false) {
  if (reset) {
    page.value = 1;
    noMore.value = false;
    applications.value = [];
  }
  if (noMore.value) return;

  isLoading.value = reset;
  isLoadingMore.value = !reset;

  try {
    const result = await getApplications(activeStatus.value, page.value);
    if (reset) {
      applications.value = result.list;
    } else {
      applications.value.push(...result.list);
    }
    noMore.value = applications.value.length >= result.total;
    page.value++;
  } finally {
    isLoading.value = false;
    isLoadingMore.value = false;
  }
}

function switchStatus(status: ApplicationStatus | "all") {
  activeStatus.value = status;
  loadApplications(true);
}

function loadMore() {
  if (!isLoadingMore.value && !noMore.value) {
    loadApplications(false);
  }
}

function statusText(status: ApplicationStatus): string {
  const map: Record<ApplicationStatus, string> = {
    submitted: "已投递",
    viewed: "已查看",
    interviewing: "面试中",
    offered: "已录用",
    rejected: "未通过",
    withdrawn: "已撤回",
  };
  return map[status] || status;
}

function formatDate(dateStr: string): string {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

function handleTap(app: Application) {
  uni.navigateTo({ url: `/pages/job-detail/index?id=${app.jobId}` });
}

function handleViewInterview(app: Application) {
  uni.navigateTo({ url: `/pages/messages/index` });
}

function handleChat(app: Application) {
  uni.navigateTo({
    url: `/pages/chat/index?jobId=${app.jobId}&company=${app.company}`,
  });
}

async function handleWithdraw(app: Application) {
  uni.showModal({
    title: "撤回投递",
    content: `确定撤回"${app.jobTitle}"的投递吗？`,
    confirmColor: "#ff4d4f",
    success: async (res) => {
      if (res.confirm) {
        await withdrawApplication(app.id);
        uni.showToast({ title: "已撤回", icon: "success" });
        loadApplications(true);
      }
    },
  });
}

function goBrowseJobs() {
  uni.switchTab({ url: "/pages/home/index" });
}

onShow(() => {
  loadApplications(true);
});
</script>

<style lang="scss" scoped>
.page-container {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f5f5f5;
}

.status-tabs {
  background: #fff;
  border-bottom: 1rpx solid #f0f0f0;
  white-space: nowrap;

  &__inner {
    display: flex;
    align-items: center;
    padding: 0 8rpx;
  }
}

.status-tab {
  display: inline-flex;
  height: 80rpx;
  align-items: center;
  padding: 0 28rpx;
  font-size: 26rpx;
  color: #666;
  white-space: nowrap;
  position: relative;

  &.active {
    color: #1677ff;
    font-weight: 600;

    &::after {
      content: "";
      position: absolute;
      bottom: 0;
      left: 50%;
      transform: translateX(-50%);
      width: 40rpx;
      height: 4rpx;
      background: #1677ff;
      border-radius: 2rpx;
    }
  }
}

.list-scroll {
  flex: 1;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 120rpx 40rpx;
  gap: 20rpx;

  &__icon { font-size: 80rpx; }
  &__text { font-size: 30rpx; color: #333; font-weight: 600; }

  &__btn {
    margin-top: 16rpx;
    padding: 20rpx 60rpx;
    background: #1677ff;
    color: #fff;
    border-radius: 48rpx;
    font-size: 28rpx;
    border: none;

    &::after { border: none; }
  }
}

.app-list {
  padding: 16rpx 24rpx;
}

.app-item {
  background: #fff;
  border-radius: 16rpx;
  padding: 28rpx;
  margin-bottom: 20rpx;

  &__header {
    display: flex;
    align-items: center;
    gap: 20rpx;
    margin-bottom: 16rpx;
  }

  &__logo {
    width: 80rpx;
    height: 80rpx;
    border-radius: 16rpx;
    flex-shrink: 0;
  }

  &__logo-placeholder {
    width: 80rpx;
    height: 80rpx;
    border-radius: 16rpx;
    background: #e6f0ff;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;

    text {
      font-size: 32rpx;
      color: #1677ff;
      font-weight: 700;
    }
  }

  &__info {
    flex: 1;
    min-width: 0;
  }

  &__job-title {
    display: block;
    font-size: 30rpx;
    font-weight: 600;
    color: #1a1a1a;
    margin-bottom: 6rpx;
  }

  &__company {
    display: block;
    font-size: 24rpx;
    color: #666;
  }

  &__status {
    padding: 8rpx 20rpx;
    border-radius: 32rpx;
    flex-shrink: 0;

    &.status-submitted { background: #e6f0ff; }
    &.status-viewed { background: #fff7e6; }
    &.status-interviewing { background: #e8f7ee; }
    &.status-offered { background: #e8f7ee; }
    &.status-rejected { background: #f5f5f5; }
    &.status-withdrawn { background: #f5f5f5; }
  }

  &__status-text {
    font-size: 24rpx;

    .status-submitted & { color: #1677ff; }
    .status-viewed & { color: #fa8c16; }
    .status-interviewing & { color: #1a9b4e; }
    .status-offered & { color: #1a9b4e; }
    .status-rejected & { color: #999; }
    .status-withdrawn & { color: #999; }
  }

  &__meta {
    display: flex;
    align-items: center;
    gap: 8rpx;
    margin-bottom: 20rpx;
  }

  &__salary { font-size: 26rpx; color: #ff6b35; font-weight: 600; }
  &__dot { font-size: 22rpx; color: #ccc; }
  &__city { font-size: 24rpx; color: #999; }
  &__date { font-size: 24rpx; color: #999; }

  &__actions {
    display: flex;
    gap: 16rpx;
  }
}

.action-btn {
  padding: 12rpx 24rpx;
  border-radius: 32rpx;
  display: flex;
  align-items: center;
  justify-content: center;

  text {
    font-size: 24rpx;
    font-weight: 600;
  }

  &--primary {
    background: #1677ff;
    text { color: #fff; }
  }

  &--secondary {
    border: 2rpx solid #e0e0e0;
    text { color: #666; }
  }

  &--chat {
    background: #e6f0ff;
    text { color: #1677ff; }
  }
}

.load-more {
  text-align: center;
  padding: 32rpx;

  text {
    font-size: 24rpx;
    color: #999;
  }
}
</style>
