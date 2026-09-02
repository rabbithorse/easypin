<script setup lang="ts">
import AccessibilityTag from './AccessibilityTag.vue'
import { useAccessibilityStore } from '../stores/accessibility'

const a11y = useAccessibilityStore()

interface Job {
  id: string
  title: string
  company_name?: string
  company_logo?: string
  salary_min?: number
  salary_max?: number
  salary_negotiable?: boolean
  city?: string
  remote_ok?: boolean
  accessibility_support?: string[]
  skill_tags?: string[]
  status?: string
}

const props = defineProps<{ job: Job }>()
const emit = defineEmits<{ click: [job: Job] }>()

function formatSalary(job: Job): string {
  if (job.salary_negotiable) return '薪资面议'
  if (job.salary_min && job.salary_max)
    return `${job.salary_min / 1000}k-${job.salary_max / 1000}k`
  if (job.salary_min) return `${job.salary_min / 1000}k+`
  return '薪资面议'
}
</script>

<template>
  <view class="job-card" :style="a11y.rootStyle" @tap="emit('click', job)">
    <view class="job-header">
      <view class="job-title-wrap">
        <text class="job-title">{{ job.title }}</text>
        <text class="job-salary">{{ formatSalary(job) }}</text>
      </view>
      <view class="company-logo">
        <image v-if="job.company_logo" :src="job.company_logo" mode="aspectFit" />
        <view v-else class="logo-placeholder">
          <text>{{ (job.company_name || '企')[0] }}</text>
        </view>
      </view>
    </view>

    <view class="job-meta">
      <text class="meta-text">{{ job.company_name }}</text>
      <text class="meta-dot"> · </text>
      <text class="meta-text">{{ job.remote_ok ? '可远程' : job.city || '地点待定' }}</text>
    </view>

    <view v-if="job.accessibility_support && job.accessibility_support.length" class="accessibility-tags">
      <AccessibilityTag
        v-for="tag in job.accessibility_support.slice(0, 3)"
        :key="tag"
        :tag="tag"
      />
    </view>

    <view v-if="job.skill_tags && job.skill_tags.length" class="skill-tags">
      <view v-for="tag in job.skill_tags.slice(0, 4)" :key="tag" class="skill-tag">
        {{ tag }}
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.job-card {
  background: #fff;
  border-radius: 16rpx;
  padding: 24rpx;
  margin-bottom: 16rpx;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.06);

  &:active {
    background: #f9f9f9;
  }
}

.job-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 12rpx;
}

.job-title-wrap {
  flex: 1;
}

.job-title {
  font-size: calc(32rpx * var(--font-scale));
  font-weight: 600;
  color: #1a1a1a;
  display: block;
  margin-bottom: 6rpx;
}

.job-salary {
  font-size: calc(30rpx * var(--font-scale));
  color: #FF6B6B;
  font-weight: 500;
}

.company-logo {
  width: 80rpx;
  height: 80rpx;
  border-radius: 12rpx;
  overflow: hidden;
  margin-left: 16rpx;

  image {
    width: 100%;
    height: 100%;
  }
}

.logo-placeholder {
  width: 80rpx;
  height: 80rpx;
  background: #4B7BEC;
  border-radius: 12rpx;
  display: flex;
  align-items: center;
  justify-content: center;

  text {
    color: #fff;
    font-size: calc(28rpx * var(--font-scale));
    font-weight: 600;
  }
}

.job-meta {
  display: flex;
  align-items: center;
  margin-bottom: 16rpx;
}

.meta-text {
  font-size: calc(24rpx * var(--font-scale));
  color: #666;
}

.meta-dot {
  color: #ccc;
  margin: 0 4rpx;
}

.accessibility-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8rpx;
  margin-bottom: 12rpx;
}

.skill-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8rpx;
}

.skill-tag {
  background: #F0F0F0;
  color: #666;
  padding: 4rpx 16rpx;
  border-radius: 8rpx;
  font-size: calc(22rpx * var(--font-scale));
}
</style>
