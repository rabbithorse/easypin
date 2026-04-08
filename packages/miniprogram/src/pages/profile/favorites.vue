<template>
  <view class="page-container">
    <scroll-view
      scroll-y
      class="list-scroll"
      @scrolltolower="loadMore"
      refresher-enabled
      :refresher-triggered="isRefreshing"
      @refresherrefresh="handleRefresh"
    >
      <view v-if="favorites.length === 0 && !isLoading" class="empty-state">
        <text class="empty-state__icon">⭐</text>
        <text class="empty-state__text">暂无收藏职位</text>
        <text class="empty-state__hint">在职位详情页点击收藏，方便后续查看</text>
        <button class="empty-state__btn" @tap="goBrowseJobs">去发现职位</button>
      </view>

      <view v-else class="fav-list">
        <JobCard
          v-for="job in favorites"
          :key="job.id"
          :job="job"
          @tap="handleTap"
          @favorite="handleUnfavorite"
        />

        <view v-if="isLoadingMore" class="load-more">
          <text>加载中...</text>
        </view>
        <view v-else-if="noMore && favorites.length > 0" class="load-more">
          <text>已显示全部收藏</text>
        </view>
      </view>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { onShow } from "@dcloudio/uni-app";
import JobCard from "@/components/JobCard.vue";
import { getFavoriteJobs, unfavoriteJob } from "@/api/jobs";
import type { Job } from "@/api/jobs";

const favorites = ref<Job[]>([]);
const isLoading = ref(false);
const isRefreshing = ref(false);
const isLoadingMore = ref(false);
const noMore = ref(false);
const page = ref(1);

async function loadFavorites(reset = false) {
  if (reset) {
    page.value = 1;
    noMore.value = false;
    favorites.value = [];
  }
  if (noMore.value) return;

  isLoading.value = reset;
  isLoadingMore.value = !reset;

  try {
    const result = await getFavoriteJobs(page.value);
    if (reset) {
      favorites.value = result.list;
    } else {
      favorites.value.push(...result.list);
    }
    noMore.value = favorites.value.length >= result.total;
    page.value++;
  } finally {
    isLoading.value = false;
    isLoadingMore.value = false;
  }
}

async function handleRefresh() {
  isRefreshing.value = true;
  await loadFavorites(true);
  isRefreshing.value = false;
}

function loadMore() {
  if (!isLoadingMore.value && !noMore.value) {
    loadFavorites(false);
  }
}

function handleTap(job: Job) {
  uni.navigateTo({ url: `/pages/job-detail/index?id=${job.id}` });
}

async function handleUnfavorite(job: Job) {
  uni.showModal({
    title: "取消收藏",
    content: `确定取消收藏"${job.title}"吗？`,
    success: async (res) => {
      if (res.confirm) {
        await unfavoriteJob(job.id);
        favorites.value = favorites.value.filter((j) => j.id !== job.id);
        uni.showToast({ title: "已取消收藏", icon: "success" });
      }
    },
  });
}

function goBrowseJobs() {
  uni.switchTab({ url: "/pages/home/index" });
}

onShow(() => {
  loadFavorites(true);
});
</script>

<style lang="scss" scoped>
.page-container {
  height: 100vh;
  background: #f5f5f5;
}

.list-scroll {
  height: 100%;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 120rpx 40rpx;
  gap: 20rpx;

  &__icon { font-size: 80rpx; }
  &__text {
    font-size: 32rpx;
    color: #333;
    font-weight: 600;
  }
  &__hint {
    font-size: 26rpx;
    color: #999;
    text-align: center;
    line-height: 1.6;
  }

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

.fav-list {
  padding: 16rpx 24rpx;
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
