<template>
  <view class="job-card" @tap="handleTap">
    <view class="job-card__header">
      <view class="job-card__title-wrap">
        <text class="job-card__title">{{ job.title }}</text>
        <text class="job-card__salary">{{ job.salary }}{{ job.salaryUnit }}</text>
      </view>
      <view class="job-card__company-row">
        <image
          v-if="job.companyLogo"
          class="job-card__logo"
          :src="job.companyLogo"
          mode="aspectFill"
        />
        <text class="job-card__company">{{ job.company }}</text>
      </view>
    </view>

    <view class="job-card__meta">
      <text class="job-card__meta-item">{{ job.city }}</text>
      <text class="job-card__meta-dot">·</text>
      <text class="job-card__meta-item">{{ job.experience }}</text>
      <text class="job-card__meta-dot">·</text>
      <text class="job-card__meta-item">{{ job.education }}</text>
      <text class="job-card__meta-dot">·</text>
      <text class="job-card__meta-item">{{ job.workType }}</text>
    </view>

    <view class="job-card__tags" v-if="job.accessibility && job.accessibility.length">
      <AccessibilityTag
        v-for="tag in job.accessibility.slice(0, 3)"
        :key="tag"
        :label="tag"
      />
    </view>

    <view class="job-card__footer">
      <text class="job-card__industry">{{ job.industry }}</text>
      <view class="job-card__actions">
        <view
          class="job-card__fav-btn"
          @tap.stop="handleFavorite"
          :aria-label="job.isFavorited ? '取消收藏' : '收藏职位'"
        >
          <text class="job-card__fav-icon" :class="{ 'is-favorited': job.isFavorited }">
            {{ job.isFavorited ? '★' : '☆' }}
          </text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import type { Job } from "@/api/jobs";
import AccessibilityTag from "./AccessibilityTag.vue";

interface Props {
  job: Job;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  tap: [job: Job];
  favorite: [job: Job];
}>();

function handleTap() {
  emit("tap", props.job);
}

function handleFavorite() {
  emit("favorite", props.job);
}
</script>

<style lang="scss" scoped>
.job-card {
  background: #ffffff;
  border-radius: 16rpx;
  padding: 28rpx 32rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.06);

  &__header {
    margin-bottom: 16rpx;
  }

  &__title-wrap {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 12rpx;
  }

  &__title {
    font-size: 32rpx;
    font-weight: 600;
    color: #1a1a1a;
    flex: 1;
    margin-right: 16rpx;
  }

  &__salary {
    font-size: 30rpx;
    font-weight: 700;
    color: #ff6b35;
    white-space: nowrap;
  }

  &__company-row {
    display: flex;
    align-items: center;
    gap: 12rpx;
  }

  &__logo {
    width: 40rpx;
    height: 40rpx;
    border-radius: 8rpx;
  }

  &__company {
    font-size: 26rpx;
    color: #666666;
  }

  &__meta {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 4rpx;
    margin-bottom: 16rpx;
  }

  &__meta-item {
    font-size: 24rpx;
    color: #999999;
  }

  &__meta-dot {
    font-size: 24rpx;
    color: #cccccc;
    margin: 0 4rpx;
  }

  &__tags {
    display: flex;
    flex-wrap: wrap;
    gap: 12rpx;
    margin-bottom: 16rpx;
  }

  &__footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  &__industry {
    font-size: 22rpx;
    color: #bbbbbb;
  }

  &__fav-btn {
    padding: 8rpx;
  }

  &__fav-icon {
    font-size: 40rpx;
    color: #cccccc;
    line-height: 1;

    &.is-favorited {
      color: #ffbb00;
    }
  }
}
</style>
