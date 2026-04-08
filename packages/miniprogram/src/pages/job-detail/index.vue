<template>
  <view class="page-container">
    <scroll-view scroll-y class="detail-scroll">
      <!-- 职位头部信息 -->
      <view class="job-header">
        <view class="job-header__title-row">
          <text class="job-header__title">{{ job.title }}</text>
          <view class="job-header__fav" @tap="handleFavorite">
            <text class="job-header__fav-icon" :class="{ active: isFavorited }">
              {{ isFavorited ? '★' : '☆' }}
            </text>
          </view>
        </view>
        <text class="job-header__salary">{{ job.salary }}{{ job.salaryUnit }}</text>

        <view class="job-header__meta">
          <text class="meta-tag">{{ job.city }} {{ job.district }}</text>
          <text class="meta-tag">{{ job.experience }}</text>
          <text class="meta-tag">{{ job.education }}</text>
          <text class="meta-tag">{{ job.workType }}</text>
        </view>

        <view class="job-header__a11y" v-if="job.accessibility && job.accessibility.length">
          <AccessibilityTag
            v-for="tag in job.accessibility"
            :key="tag"
            :label="tag"
          />
        </view>

        <view class="job-header__publish">
          <text class="job-header__company">{{ job.company }}</text>
          <text class="job-header__date">发布于 {{ job.publishedAt }}</text>
        </view>
      </view>

      <!-- 职位描述 -->
      <view class="section-card">
        <text class="section-card__title">职位描述</text>
        <text class="section-card__content">{{ job.description }}</text>
      </view>

      <!-- 任职要求 -->
      <view class="section-card">
        <text class="section-card__title">任职要求</text>
        <text class="section-card__content">{{ job.requirements }}</text>
      </view>

      <!-- 福利待遇 -->
      <view class="section-card" v-if="job.benefits">
        <text class="section-card__title">福利待遇</text>
        <text class="section-card__content">{{ job.benefits }}</text>
      </view>

      <!-- 无障碍设施详情 -->
      <view class="section-card a11y-section">
        <view class="section-card__title-row">
          <text class="section-card__title">无障碍设施</text>
          <text class="a11y-badge">无障碍认证</text>
        </view>
        <text class="section-card__content">{{ job.accessibilityDetail || '该公司提供完善的无障碍设施，欢迎残疾人朋友应聘。' }}</text>
        <view class="a11y-tags-wrap">
          <AccessibilityTag
            v-for="tag in job.accessibility"
            :key="tag"
            :label="tag"
          />
        </view>
      </view>

      <!-- 公司信息 -->
      <view class="section-card">
        <text class="section-card__title">公司介绍</text>
        <view class="company-info">
          <view class="company-info__header">
            <image
              v-if="job.companyLogo"
              :src="job.companyLogo"
              mode="aspectFill"
              class="company-info__logo"
            />
            <view class="company-info__detail">
              <text class="company-info__name">{{ job.company }}</text>
              <text class="company-info__meta">{{ job.companyType }} · {{ job.companySize }}</text>
              <text class="company-info__industry">{{ job.industry }}</text>
            </view>
          </view>
          <text class="section-card__content">{{ job.companyIntro }}</text>
        </view>
      </view>

      <!-- HR信息 -->
      <view class="section-card hr-card">
        <text class="section-card__title">招聘负责人</text>
        <view class="hr-info">
          <view class="hr-info__avatar">
            <text class="hr-info__avatar-text">{{ job.hrName?.charAt(0) || 'HR' }}</text>
          </view>
          <view class="hr-info__detail">
            <text class="hr-info__name">{{ job.hrName }}</text>
            <text class="hr-info__title">{{ job.hrTitle }}</text>
          </view>
          <view class="hr-info__chat" @tap="handleChat">
            <text class="hr-info__chat-text">立即沟通</text>
          </view>
        </view>
      </view>

      <!-- 工作地址 -->
      <view class="section-card" v-if="job.address">
        <text class="section-card__title">工作地点</text>
        <text class="address-text">{{ job.address }}</text>
      </view>

      <!-- 底部占位 -->
      <view style="height: 160rpx;" />
    </scroll-view>

    <!-- 底部操作栏 -->
    <view class="bottom-bar">
      <view class="bottom-bar__hr" @tap="handleChat">
        <text class="bottom-bar__icon">💬</text>
        <text class="bottom-bar__label">联系HR</text>
      </view>
      <view class="bottom-bar__divider" />
      <view class="bottom-bar__fav" @tap="handleFavorite">
        <text class="bottom-bar__icon">{{ isFavorited ? '★' : '☆' }}</text>
        <text class="bottom-bar__label">{{ isFavorited ? '已收藏' : '收藏' }}</text>
      </view>
      <button
        class="bottom-bar__apply-btn"
        @tap="handleApply"
        :loading="isApplying"
        :disabled="hasApplied"
      >
        {{ hasApplied ? '已投递' : '立即投递' }}
      </button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from "vue";
import { onLoad } from "@dcloudio/uni-app";
import AccessibilityTag from "@/components/AccessibilityTag.vue";
import { getJobDetail, favoriteJob, unfavoriteJob } from "@/api/jobs";
import { applyJob } from "@/api/applications";
import type { JobDetail } from "@/api/jobs";
import { useAuthStore } from "@/store/auth";

const authStore = useAuthStore();

const job = ref<Partial<JobDetail>>({
  title: "加载中...",
  salary: "",
  salaryUnit: "元/月",
  accessibility: [],
});

const isFavorited = ref(false);
const hasApplied = ref(false);
const isApplying = ref(false);
let jobId = "";

onLoad((options) => {
  jobId = options?.id || "";
  if (jobId) {
    fetchJobDetail(jobId);
  }
});

async function fetchJobDetail(id: string) {
  try {
    const detail = await getJobDetail(id);
    job.value = detail;
    isFavorited.value = detail.isFavorited;
    uni.setNavigationBarTitle({ title: detail.title });
  } catch {
    uni.showToast({ title: "职位信息加载失败", icon: "none" });
  }
}

async function handleFavorite() {
  if (!authStore.isLoggedIn) {
    uni.navigateTo({ url: "/pages/login/index" });
    return;
  }
  try {
    if (isFavorited.value) {
      await unfavoriteJob(jobId);
      isFavorited.value = false;
      uni.showToast({ title: "已取消收藏", icon: "none" });
    } else {
      await favoriteJob(jobId);
      isFavorited.value = true;
      uni.showToast({ title: "收藏成功", icon: "success" });
    }
  } catch {
    // 错误已在 request 中处理
  }
}

async function handleApply() {
  if (!authStore.isLoggedIn) {
    uni.navigateTo({ url: "/pages/login/index" });
    return;
  }
  if (!authStore.isApproved) {
    uni.showModal({
      title: "暂不可投递",
      content: "您的账号正在审核中，审核通过后即可投递职位",
      showCancel: false,
    });
    return;
  }
  if (hasApplied.value) return;

  isApplying.value = true;
  try {
    await applyJob(jobId);
    hasApplied.value = true;
    uni.showToast({ title: "投递成功！", icon: "success" });
  } finally {
    isApplying.value = false;
  }
}

function handleChat() {
  if (!authStore.isLoggedIn) {
    uni.navigateTo({ url: "/pages/login/index" });
    return;
  }
  uni.navigateTo({ url: `/pages/chat/index?jobId=${jobId}&company=${job.value.company}` });
}
</script>

<style lang="scss" scoped>
.page-container {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f5f5f5;
}

.detail-scroll {
  flex: 1;
  overflow: hidden;
}

.job-header {
  background: #fff;
  padding: 32rpx;
  margin-bottom: 16rpx;

  &__title-row {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    margin-bottom: 16rpx;
  }

  &__title {
    font-size: 40rpx;
    font-weight: 700;
    color: #1a1a1a;
    flex: 1;
    margin-right: 16rpx;
  }

  &__fav {
    padding: 8rpx;
  }

  &__fav-icon {
    font-size: 48rpx;
    color: #ccc;
    line-height: 1;

    &.active {
      color: #ffbb00;
    }
  }

  &__salary {
    display: block;
    font-size: 40rpx;
    font-weight: 700;
    color: #ff6b35;
    margin-bottom: 20rpx;
  }

  &__meta {
    display: flex;
    flex-wrap: wrap;
    gap: 12rpx;
    margin-bottom: 20rpx;
  }

  &__a11y {
    display: flex;
    flex-wrap: wrap;
    gap: 12rpx;
    margin-bottom: 24rpx;
  }

  &__publish {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  &__company {
    font-size: 28rpx;
    color: #1677ff;
    font-weight: 600;
  }

  &__date {
    font-size: 22rpx;
    color: #999;
  }
}

.meta-tag {
  padding: 8rpx 20rpx;
  background: #f5f5f5;
  border-radius: 32rpx;
  font-size: 24rpx;
  color: #666;
}

.section-card {
  background: #fff;
  margin: 0 0 16rpx;
  padding: 32rpx;

  &__title {
    display: block;
    font-size: 30rpx;
    font-weight: 700;
    color: #1a1a1a;
    margin-bottom: 20rpx;
  }

  &__title-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 20rpx;
  }

  &__content {
    font-size: 28rpx;
    color: #444;
    line-height: 1.8;
    display: block;
    white-space: pre-line;
  }
}

.a11y-badge {
  font-size: 22rpx;
  color: #1a9b4e;
  background: #e8f7ee;
  padding: 6rpx 16rpx;
  border-radius: 32rpx;
}

.a11y-tags-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
  margin-top: 20rpx;
}

.company-info {
  &__header {
    display: flex;
    align-items: center;
    gap: 20rpx;
    margin-bottom: 20rpx;
  }

  &__logo {
    width: 80rpx;
    height: 80rpx;
    border-radius: 16rpx;
  }

  &__detail {
    flex: 1;
  }

  &__name {
    display: block;
    font-size: 30rpx;
    font-weight: 600;
    color: #1a1a1a;
    margin-bottom: 8rpx;
  }

  &__meta {
    display: block;
    font-size: 24rpx;
    color: #666;
    margin-bottom: 4rpx;
  }

  &__industry {
    display: block;
    font-size: 24rpx;
    color: #999;
  }
}

.hr-card {
  // nothing extra
}

.hr-info {
  display: flex;
  align-items: center;
  gap: 20rpx;

  &__avatar {
    width: 88rpx;
    height: 88rpx;
    border-radius: 50%;
    background: #1677ff;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  &__avatar-text {
    font-size: 32rpx;
    color: #fff;
    font-weight: 700;
  }

  &__detail {
    flex: 1;
  }

  &__name {
    display: block;
    font-size: 28rpx;
    font-weight: 600;
    color: #333;
  }

  &__title {
    display: block;
    font-size: 24rpx;
    color: #999;
    margin-top: 4rpx;
  }

  &__chat {
    background: #e6f0ff;
    border-radius: 32rpx;
    padding: 12rpx 28rpx;
  }

  &__chat-text {
    font-size: 26rpx;
    color: #1677ff;
    font-weight: 600;
  }
}

.address-text {
  font-size: 28rpx;
  color: #444;
  line-height: 1.6;
}

.bottom-bar {
  height: 120rpx;
  background: #fff;
  display: flex;
  align-items: center;
  padding: 0 32rpx;
  gap: 24rpx;
  box-shadow: 0 -2rpx 16rpx rgba(0, 0, 0, 0.08);
  padding-bottom: env(safe-area-inset-bottom);

  &__hr,
  &__fav {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4rpx;
    min-width: 80rpx;
  }

  &__icon {
    font-size: 40rpx;
    line-height: 1;
  }

  &__label {
    font-size: 20rpx;
    color: #666;
  }

  &__divider {
    width: 1rpx;
    height: 60rpx;
    background: #f0f0f0;
  }

  &__apply-btn {
    flex: 1;
    height: 88rpx;
    line-height: 88rpx;
    background: #1677ff;
    color: #fff;
    border-radius: 44rpx;
    font-size: 32rpx;
    font-weight: 600;
    border: none;
    text-align: center;

    &[disabled] {
      background: #ccc;
    }

    &::after {
      border: none;
    }
  }
}
</style>
