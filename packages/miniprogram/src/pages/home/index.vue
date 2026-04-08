<template>
  <view class="home-page">
    <!-- 顶部搜索栏 -->
    <view class="search-bar">
      <view class="search-bar__input-wrap" @tap="handleSearchTap">
        <text class="search-bar__icon">🔍</text>
        <text class="search-bar__placeholder">搜索职位、公司</text>
      </view>
      <view class="search-bar__filter" @tap="showFilterPanel = true">
        <text class="search-bar__filter-icon">⚙</text>
        <text class="search-bar__filter-text">筛选</text>
      </view>
    </view>

    <!-- 求职偏好横条 -->
    <view class="pref-banner" @tap="handleSetPreference" v-if="!hasPreference">
      <text class="pref-banner__text">设置求职偏好，获取精准职位推荐 →</text>
    </view>
    <view class="pref-tags-bar" v-else>
      <scroll-view scroll-x class="pref-tags-scroll">
        <view class="pref-tags">
          <view
            v-for="tag in prefTags"
            :key="tag"
            class="pref-tag"
          >
            <text>{{ tag }}</text>
          </view>
          <view class="pref-tag pref-tag--edit" @tap="handleSetPreference">
            <text>编辑偏好</text>
          </view>
        </view>
      </scroll-view>
    </view>

    <!-- 快捷筛选标签 -->
    <scroll-view scroll-x class="quick-filter">
      <view class="quick-filter__inner">
        <view
          v-for="item in quickFilters"
          :key="item.value"
          class="quick-filter__item"
          :class="{ active: activeFilter === item.value }"
          @tap="handleQuickFilter(item.value)"
        >
          <text>{{ item.label }}</text>
        </view>
      </view>
    </scroll-view>

    <!-- 职位列表 -->
    <scroll-view
      scroll-y
      class="job-list-scroll"
      @scrolltolower="loadMore"
      refresher-enabled
      :refresher-triggered="isRefreshing"
      @refresherrefresh="handleRefresh"
    >
      <!-- 加载中骨架 -->
      <view v-if="isLoading && jobs.length === 0" class="skeleton-list">
        <view v-for="i in 5" :key="i" class="skeleton-card">
          <view class="skeleton-line skeleton-line--title" />
          <view class="skeleton-line skeleton-line--sub" />
          <view class="skeleton-line skeleton-line--meta" />
        </view>
      </view>

      <!-- 职位卡片列表 -->
      <view v-else class="job-list">
        <view class="job-list__inner" v-if="jobs.length > 0">
          <JobCard
            v-for="job in jobs"
            :key="job.id"
            :job="job"
            @tap="handleJobTap"
            @favorite="handleFavorite"
          />
        </view>

        <!-- 空状态 -->
        <view v-else class="empty-state">
          <text class="empty-state__icon">📋</text>
          <text class="empty-state__text">暂无职位推荐</text>
          <text class="empty-state__hint">尝试调整筛选条件或求职偏好</text>
        </view>

        <!-- 加载更多 -->
        <view class="load-more" v-if="jobs.length > 0">
          <text v-if="isLoadingMore" class="load-more__text">加载中...</text>
          <text v-else-if="noMore" class="load-more__text">已显示全部职位</text>
        </view>
      </view>
    </scroll-view>

    <!-- 筛选面板（弹出层） -->
    <view v-if="showFilterPanel" class="filter-mask" @tap="showFilterPanel = false" />
    <view class="filter-panel" :class="{ show: showFilterPanel }">
      <view class="filter-panel__header">
        <text class="filter-panel__title">筛选职位</text>
        <text class="filter-panel__reset" @tap="resetFilter">重置</text>
      </view>

      <scroll-view scroll-y class="filter-panel__body">
        <!-- 城市 -->
        <view class="filter-section">
          <text class="filter-section__label">城市</text>
          <view class="filter-option-grid">
            <view
              v-for="city in cityOptions"
              :key="city"
              class="filter-option"
              :class="{ active: filterForm.city === city }"
              @tap="filterForm.city = filterForm.city === city ? '' : city"
            >
              <text>{{ city }}</text>
            </view>
          </view>
        </view>

        <!-- 工作性质 -->
        <view class="filter-section">
          <text class="filter-section__label">工作性质</text>
          <view class="filter-option-grid">
            <view
              v-for="type in workTypeOptions"
              :key="type"
              class="filter-option"
              :class="{ active: filterForm.workType === type }"
              @tap="filterForm.workType = filterForm.workType === type ? '' : type"
            >
              <text>{{ type }}</text>
            </view>
          </view>
        </view>

        <!-- 无障碍设施 -->
        <view class="filter-section">
          <text class="filter-section__label">无障碍设施</text>
          <view class="filter-option-grid">
            <view
              v-for="tag in accessibilityOptions"
              :key="tag"
              class="filter-option"
              :class="{ active: filterForm.accessibility === tag }"
              @tap="filterForm.accessibility = filterForm.accessibility === tag ? '' : tag"
            >
              <text>{{ tag }}</text>
            </view>
          </view>
        </view>
      </scroll-view>

      <view class="filter-panel__footer">
        <button class="btn-primary filter-panel__confirm" @tap="applyFilter">
          确认筛选
        </button>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { onPullDownRefresh, onReachBottom } from "@dcloudio/uni-app";
import JobCard from "@/components/JobCard.vue";
import { getRecommendedJobs, searchJobs, favoriteJob, unfavoriteJob } from "@/api/jobs";
import type { Job } from "@/api/jobs";
import { useJobPreferenceStore } from "@/store/jobPreference";

const prefStore = useJobPreferenceStore();
const hasPreference = computed(() => prefStore.hasPreference);

const prefTags = computed(() => {
  const p = prefStore.preference;
  return [...p.jobTypes, ...p.cities, ...p.workTypes].slice(0, 5);
});

const quickFilters = [
  { label: "全部", value: "" },
  { label: "无障碍通道", value: "accessible" },
  { label: "远程办公", value: "remote" },
  { label: "弹性工时", value: "flexible" },
  { label: "听力友好", value: "hearing-friendly" },
  { label: "视力友好", value: "vision-friendly" },
];

const cityOptions = ["北京", "上海", "广州", "深圳", "成都", "杭州", "武汉", "南京"];
const workTypeOptions = ["全职", "兼职", "实习", "远程"];
const accessibilityOptions = [
  "无障碍通道",
  "无障碍停车位",
  "无障碍卫生间",
  "电梯",
  "盲道",
  "手语支持",
  "轮椅友好",
];

const jobs = ref<Job[]>([]);
const isLoading = ref(false);
const isRefreshing = ref(false);
const isLoadingMore = ref(false);
const noMore = ref(false);
const page = ref(1);
const activeFilter = ref("");
const showFilterPanel = ref(false);

const filterForm = ref({
  city: "",
  workType: "",
  accessibility: "",
});

async function loadJobs(reset = false) {
  if (reset) {
    page.value = 1;
    noMore.value = false;
    jobs.value = [];
  }
  if (noMore.value) return;

  isLoading.value = reset;
  isLoadingMore.value = !reset;

  try {
    const result = await getRecommendedJobs(page.value, 20);
    if (reset) {
      jobs.value = result.list;
    } else {
      jobs.value.push(...result.list);
    }
    noMore.value = jobs.value.length >= result.total;
    page.value++;
  } catch (e) {
    // 静默失败，保留现有数据
  } finally {
    isLoading.value = false;
    isLoadingMore.value = false;
  }
}

async function handleRefresh() {
  isRefreshing.value = true;
  await loadJobs(true);
  isRefreshing.value = false;
  uni.stopPullDownRefresh();
}

async function loadMore() {
  if (!isLoadingMore.value && !noMore.value) {
    await loadJobs(false);
  }
}

function handleJobTap(job: Job) {
  uni.navigateTo({ url: `/pages/job-detail/index?id=${job.id}` });
}

async function handleFavorite(job: Job) {
  const jobIndex = jobs.value.findIndex((j) => j.id === job.id);
  if (jobIndex === -1) return;

  try {
    if (job.isFavorited) {
      await unfavoriteJob(job.id);
      jobs.value[jobIndex].isFavorited = false;
    } else {
      await favoriteJob(job.id);
      jobs.value[jobIndex].isFavorited = true;
    }
  } catch {
    // 错误已在 request 中提示
  }
}

function handleQuickFilter(value: string) {
  activeFilter.value = value;
  loadJobs(true);
}

function handleSetPreference() {
  uni.showModal({
    title: "求职偏好",
    content: "前往设置您的求职偏好，获取精准推荐",
    confirmText: "去设置",
    success: (res) => {
      if (res.confirm) {
        uni.navigateTo({ url: "/pages/profile/settings" });
      }
    },
  });
}

function handleSearchTap() {
  // 跳转搜索页或弹出搜索框
  uni.showToast({ title: "搜索功能开发中", icon: "none" });
}

function resetFilter() {
  filterForm.value = { city: "", workType: "", accessibility: "" };
}

function applyFilter() {
  showFilterPanel.value = false;
  loadJobs(true);
}

onPullDownRefresh(() => {
  handleRefresh();
});

onReachBottom(() => {
  loadMore();
});

onMounted(() => {
  prefStore.loadFromStorage();
  loadJobs(true);
});
</script>

<style lang="scss" scoped>
.home-page {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f5f5f5;
}

.search-bar {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 20rpx 24rpx;
  background: #1677ff;

  &__input-wrap {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 12rpx;
    background: rgba(255, 255, 255, 0.2);
    border-radius: 40rpx;
    height: 72rpx;
    padding: 0 24rpx;
  }

  &__icon {
    font-size: 28rpx;
  }

  &__placeholder {
    font-size: 26rpx;
    color: rgba(255, 255, 255, 0.8);
  }

  &__filter {
    display: flex;
    align-items: center;
    gap: 8rpx;
    background: rgba(255, 255, 255, 0.2);
    border-radius: 40rpx;
    height: 72rpx;
    padding: 0 24rpx;
  }

  &__filter-icon {
    font-size: 28rpx;
    color: #fff;
  }

  &__filter-text {
    font-size: 26rpx;
    color: #fff;
  }
}

.pref-banner {
  background: #fff8e6;
  padding: 20rpx 32rpx;
  border-bottom: 1rpx solid #ffe58f;

  &__text {
    font-size: 26rpx;
    color: #d48806;
  }
}

.pref-tags-bar {
  background: #ffffff;
  padding: 16rpx 0;
  border-bottom: 1rpx solid #f0f0f0;
}

.pref-tags-scroll {
  white-space: nowrap;
}

.pref-tags {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 0 24rpx;
}

.pref-tag {
  display: inline-flex;
  align-items: center;
  padding: 10rpx 24rpx;
  background: #e6f0ff;
  border-radius: 32rpx;

  text {
    font-size: 24rpx;
    color: #1677ff;
    white-space: nowrap;
  }

  &--edit {
    background: #f0f0f0;

    text {
      color: #666;
    }
  }
}

.quick-filter {
  background: #ffffff;
  border-bottom: 1rpx solid #f0f0f0;
  white-space: nowrap;

  &__inner {
    display: flex;
    align-items: center;
    padding: 0 16rpx;
    gap: 8rpx;
  }

  &__item {
    display: inline-flex;
    height: 72rpx;
    align-items: center;
    padding: 0 24rpx;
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
}

.job-list-scroll {
  flex: 1;
  overflow: hidden;
}

.job-list {
  padding: 16rpx 24rpx;
}

.skeleton-list {
  padding: 16rpx 24rpx;
}

.skeleton-card {
  background: #fff;
  border-radius: 16rpx;
  padding: 28rpx 32rpx;
  margin-bottom: 20rpx;
}

.skeleton-line {
  background: #f0f0f0;
  border-radius: 8rpx;
  margin-bottom: 16rpx;

  &--title {
    height: 36rpx;
    width: 60%;
  }

  &--sub {
    height: 28rpx;
    width: 80%;
  }

  &--meta {
    height: 24rpx;
    width: 90%;
    margin-bottom: 0;
  }
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 120rpx 40rpx;
  gap: 20rpx;

  &__icon {
    font-size: 80rpx;
  }

  &__text {
    font-size: 32rpx;
    color: #333;
    font-weight: 600;
  }

  &__hint {
    font-size: 26rpx;
    color: #999;
  }
}

.load-more {
  text-align: center;
  padding: 32rpx;

  &__text {
    font-size: 24rpx;
    color: #999;
  }
}

/* 筛选面板 */
.filter-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 100;
}

.filter-panel {
  position: fixed;
  right: 0;
  top: 0;
  bottom: 0;
  width: 600rpx;
  background: #ffffff;
  z-index: 101;
  display: flex;
  flex-direction: column;
  transform: translateX(100%);
  transition: transform 0.3s ease;

  &.show {
    transform: translateX(0);
  }

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 40rpx 32rpx;
    border-bottom: 1rpx solid #f0f0f0;
  }

  &__title {
    font-size: 32rpx;
    font-weight: 700;
    color: #1a1a1a;
  }

  &__reset {
    font-size: 26rpx;
    color: #999;
  }

  &__body {
    flex: 1;
    padding: 24rpx;
  }

  &__footer {
    padding: 24rpx;
    border-top: 1rpx solid #f0f0f0;
  }

  &__confirm {
    width: 100%;
    height: 88rpx;
    line-height: 88rpx;
    background: #1677ff;
    color: #fff;
    border-radius: 44rpx;
    font-size: 30rpx;
    border: none;

    &::after {
      border: none;
    }
  }
}

.filter-section {
  margin-bottom: 40rpx;

  &__label {
    display: block;
    font-size: 28rpx;
    font-weight: 600;
    color: #333;
    margin-bottom: 20rpx;
  }
}

.filter-option-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}

.filter-option {
  padding: 12rpx 28rpx;
  border-radius: 32rpx;
  border: 2rpx solid #e0e0e0;
  font-size: 26rpx;
  color: #666;

  &.active {
    border-color: #1677ff;
    background: #e6f0ff;
    color: #1677ff;
  }
}
</style>
