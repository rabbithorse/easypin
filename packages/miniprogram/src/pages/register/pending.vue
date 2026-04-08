<template>
  <view class="page-container">
    <!-- 审核状态卡片 -->
    <view class="status-card">
      <view class="status-card__icon-wrap">
        <text class="status-card__icon">⏳</text>
      </view>
      <text class="status-card__title">资料审核中</text>
      <text class="status-card__desc">
        您的资料已提交，我们将在1-3个工作日内完成审核。审核通过后您将收到通知，届时可以投递职位。
      </text>
      <view class="status-card__steps">
        <view class="status-step done">
          <view class="status-step__dot" />
          <view class="status-step__content">
            <text class="status-step__title">资料提交</text>
            <text class="status-step__time">已完成</text>
          </view>
        </view>
        <view class="status-step__line" />
        <view class="status-step active">
          <view class="status-step__dot" />
          <view class="status-step__content">
            <text class="status-step__title">人工审核</text>
            <text class="status-step__time">审核中（1-3个工作日）</text>
          </view>
        </view>
        <view class="status-step__line" />
        <view class="status-step">
          <view class="status-step__dot" />
          <view class="status-step__content">
            <text class="status-step__title">审核完成</text>
            <text class="status-step__time">等待中</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 提示说明 -->
    <view class="tip-card">
      <text class="tip-card__title">温馨提示</text>
      <view class="tip-item">
        <text class="tip-item__dot">•</text>
        <text class="tip-item__text">审核期间您可以浏览职位，但暂时无法投递</text>
      </view>
      <view class="tip-item">
        <text class="tip-item__dot">•</text>
        <text class="tip-item__text">审核通过后将通过短信和小程序通知您</text>
      </view>
      <view class="tip-item">
        <text class="tip-item__dot">•</text>
        <text class="tip-item__text">如有疑问可联系客服：400-XXX-XXXX</text>
      </view>
    </view>

    <!-- 操作按钮 -->
    <view class="actions">
      <button class="btn-primary" @tap="handleBrowseJobs">
        浏览职位推荐
      </button>
      <button class="btn-outline" @tap="handleContact" style="margin-top: 24rpx;">
        联系客服咨询
      </button>
    </view>

    <!-- 热门职位预览 -->
    <view class="preview-section">
      <view class="preview-section__header">
        <text class="preview-section__title">热门职位预览</text>
      </view>
      <view class="preview-job-list">
        <view
          v-for="job in previewJobs"
          :key="job.id"
          class="preview-job-item"
          @tap="handleJobTap(job.id)"
        >
          <view class="preview-job-item__main">
            <text class="preview-job-item__title">{{ job.title }}</text>
            <text class="preview-job-item__salary">{{ job.salary }}</text>
          </view>
          <text class="preview-job-item__company">{{ job.company }} · {{ job.city }}</text>
          <view class="preview-job-item__tags">
            <view v-for="tag in job.tags" :key="tag" class="preview-job-item__tag">
              <text>{{ tag }}</text>
            </view>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from "vue";

// 模拟预览职位数据（审核期间可见但不可投递）
const previewJobs = ref([
  {
    id: "1",
    title: "行政文员",
    company: "某科技有限公司",
    city: "北京",
    salary: "4000-6000元/月",
    tags: ["无障碍通道", "弹性工时", "全职"],
  },
  {
    id: "2",
    title: "客服专员",
    company: "某电商平台",
    city: "上海",
    salary: "5000-7000元/月",
    tags: ["远程办公", "听力友好", "全职"],
  },
  {
    id: "3",
    title: "数据录入员",
    company: "某数据服务公司",
    city: "成都",
    salary: "3500-5000元/月",
    tags: ["轮椅友好", "弹性工时", "兼职"],
  },
]);

function handleBrowseJobs() {
  uni.switchTab({ url: "/pages/home/index" });
}

function handleJobTap(jobId: string) {
  uni.navigateTo({ url: `/pages/job-detail/index?id=${jobId}` });
}

function handleContact() {
  uni.showModal({
    title: "联系客服",
    content: "客服电话：400-XXX-XXXX\n工作时间：周一至周五 9:00-18:00",
    confirmText: "拨打电话",
    success: (res) => {
      if (res.confirm) {
        uni.makePhoneCall({ phoneNumber: "400XXXXXXX" });
      }
    },
  });
}
</script>

<style lang="scss" scoped>
.page-container {
  background: #f5f5f5;
  min-height: 100vh;
  padding-bottom: 60rpx;
}

.status-card {
  background: #fff;
  margin: 24rpx;
  border-radius: 24rpx;
  padding: 48rpx 40rpx;
  text-align: center;

  &__icon-wrap {
    width: 120rpx;
    height: 120rpx;
    background: #fff8e6;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 0 auto 24rpx;
  }

  &__icon {
    font-size: 56rpx;
  }

  &__title {
    display: block;
    font-size: 36rpx;
    font-weight: 700;
    color: #1a1a1a;
    margin-bottom: 16rpx;
  }

  &__desc {
    display: block;
    font-size: 26rpx;
    color: #666;
    line-height: 1.7;
    margin-bottom: 40rpx;
    text-align: left;
  }
}

.status-step {
  display: flex;
  align-items: flex-start;
  gap: 20rpx;

  &__dot {
    width: 24rpx;
    height: 24rpx;
    border-radius: 50%;
    background: #d0d0d0;
    flex-shrink: 0;
    margin-top: 8rpx;
  }

  &.done &__dot {
    background: #52c41a;
  }

  &.active &__dot {
    background: #1677ff;
    box-shadow: 0 0 0 6rpx rgba(22, 119, 255, 0.2);
  }

  &__content {
    flex: 1;
    text-align: left;
  }

  &__title {
    display: block;
    font-size: 28rpx;
    color: #333;
    font-weight: 500;
  }

  &__time {
    display: block;
    font-size: 22rpx;
    color: #999;
    margin-top: 4rpx;
  }

  &.active &__title {
    color: #1677ff;
  }

  &__line {
    width: 2rpx;
    height: 40rpx;
    background: #e0e0e0;
    margin: 8rpx 0 8rpx 11rpx;
  }
}

.status-steps {
  text-align: left;
}

.tip-card {
  background: #fff8e6;
  margin: 0 24rpx 24rpx;
  border-radius: 16rpx;
  padding: 28rpx 32rpx;
  border-left: 6rpx solid #faad14;

  &__title {
    display: block;
    font-size: 28rpx;
    font-weight: 600;
    color: #faad14;
    margin-bottom: 16rpx;
  }
}

.tip-item {
  display: flex;
  gap: 12rpx;
  margin-bottom: 12rpx;

  &:last-child {
    margin-bottom: 0;
  }

  &__dot {
    color: #faad14;
    font-size: 28rpx;
    flex-shrink: 0;
  }

  &__text {
    font-size: 26rpx;
    color: #664d00;
    line-height: 1.6;
  }
}

.actions {
  padding: 0 24rpx 40rpx;
  display: flex;
  flex-direction: column;
}

.btn-primary {
  width: 100%;
  height: 96rpx;
  line-height: 96rpx;
  background: #1677ff;
  color: #fff;
  border-radius: 48rpx;
  font-size: 32rpx;
  border: none;

  &::after {
    border: none;
  }
}

.btn-outline {
  width: 100%;
  height: 96rpx;
  line-height: 96rpx;
  background: transparent;
  color: #1677ff;
  border-radius: 48rpx;
  font-size: 32rpx;
  border: 2rpx solid #1677ff;

  &::after {
    border: none;
  }
}

.preview-section {
  margin: 0 24rpx;

  &__header {
    margin-bottom: 16rpx;
  }

  &__title {
    font-size: 30rpx;
    font-weight: 700;
    color: #1a1a1a;
  }
}

.preview-job-item {
  background: #fff;
  border-radius: 16rpx;
  padding: 28rpx;
  margin-bottom: 16rpx;

  &__main {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 10rpx;
  }

  &__title {
    font-size: 30rpx;
    font-weight: 600;
    color: #1a1a1a;
  }

  &__salary {
    font-size: 28rpx;
    color: #ff6b35;
    font-weight: 600;
  }

  &__company {
    font-size: 24rpx;
    color: #999;
    display: block;
    margin-bottom: 16rpx;
  }

  &__tags {
    display: flex;
    flex-wrap: wrap;
    gap: 12rpx;
  }

  &__tag {
    background: #e8f7ee;
    border-radius: 32rpx;
    padding: 6rpx 16rpx;

    text {
      font-size: 22rpx;
      color: #1a9b4e;
    }
  }
}
</style>
