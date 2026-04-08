<template>
  <view class="page-container">
    <scroll-view scroll-y class="content-scroll">
      <!-- 面试状态卡片 -->
      <view class="status-banner" :class="`status-banner--${interview.status}`">
        <text class="status-banner__icon">{{ statusIcon }}</text>
        <text class="status-banner__text">{{ statusText }}</text>
      </view>

      <!-- 面试信息卡片 -->
      <view class="info-card">
        <text class="info-card__title">面试信息</text>

        <view class="info-row">
          <text class="info-row__label">招聘公司</text>
          <text class="info-row__value">{{ interview.company }}</text>
        </view>
        <view class="info-row">
          <text class="info-row__label">应聘岗位</text>
          <text class="info-row__value">{{ interview.jobTitle }}</text>
        </view>
        <view class="info-row">
          <text class="info-row__label">面试类型</text>
          <text class="info-row__value">{{ interviewTypeText }}</text>
        </view>
        <view class="info-row">
          <text class="info-row__label">面试时间</text>
          <text class="info-row__value highlight">{{ interview.scheduledAt }}</text>
        </view>
        <view class="info-row" v-if="interview.interviewType === 'offline' && interview.address">
          <text class="info-row__label">面试地点</text>
          <text class="info-row__value">{{ interview.address }}</text>
        </view>
        <view class="info-row" v-if="interview.interviewType === 'online' && interview.meetingLink">
          <text class="info-row__label">会议链接</text>
          <text class="info-row__value info-row__value--link" @tap="copyLink">
            {{ interview.meetingLink }}
          </text>
        </view>
        <view class="info-row">
          <text class="info-row__label">面试官</text>
          <text class="info-row__value">{{ interview.interviewerName }} · {{ interview.interviewerTitle }}</text>
        </view>
        <view class="info-row" v-if="interview.notes">
          <text class="info-row__label">备注说明</text>
          <text class="info-row__value">{{ interview.notes }}</text>
        </view>
      </view>

      <!-- 操作提示 -->
      <view class="tip-card" v-if="interview.status === 'pending'">
        <text class="tip-card__text">请在面试前1小时确认参加，若无法参加请提前告知HR，尊重双方时间。</text>
      </view>

      <!-- 协商时间输入 -->
      <view v-if="isNegotiating" class="negotiate-card">
        <text class="negotiate-card__title">申请调整面试时间</text>
        <view class="form-row">
          <text class="form-row__label">期望时间</text>
          <picker mode="dateTime" :value="proposedTime" @change="(e) => proposedTime = e.detail.value">
            <view class="form-row__picker">
              <text :class="proposedTime ? 'value-text' : 'placeholder'">
                {{ proposedTime || '请选择日期时间' }}
              </text>
              <text class="arrow">›</text>
            </view>
          </picker>
        </view>
        <view class="form-textarea-row">
          <text class="form-row__label">备注说明</text>
          <textarea
            class="negotiate-textarea"
            placeholder="说明协商原因（选填）"
            placeholder-class="placeholder"
            v-model="negotiateNote"
            :maxlength="200"
          />
        </view>
        <view class="negotiate-actions">
          <view class="btn-sm btn-sm--cancel" @tap="isNegotiating = false">取消</view>
          <view class="btn-sm btn-sm--confirm" @tap="handleNegotiateSubmit">提交申请</view>
        </view>
      </view>

      <view style="height: 200rpx;" />
    </scroll-view>

    <!-- 底部操作按钮（仅待确认状态显示） -->
    <view v-if="interview.status === 'pending'" class="bottom-bar">
      <view class="bottom-bar__btn bottom-bar__btn--decline" @tap="handleDecline">
        <text>婉拒面试</text>
      </view>
      <view class="bottom-bar__btn bottom-bar__btn--negotiate" @tap="isNegotiating = !isNegotiating">
        <text>协商时间</text>
      </view>
      <view class="bottom-bar__btn bottom-bar__btn--confirm" @tap="handleConfirm">
        <text>确认参加</text>
      </view>
    </view>

    <!-- 已确认状态 -->
    <view v-else-if="interview.status === 'confirmed'" class="bottom-bar">
      <view class="bottom-bar__info">
        <text class="bottom-bar__info-text">已确认参加，请按时出席</text>
      </view>
      <view class="bottom-bar__btn bottom-bar__btn--chat" @tap="handleChat">
        <text>联系HR</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from "vue";
import { onLoad } from "@dcloudio/uni-app";
import {
  getInterviewDetail,
  confirmInterview,
  negotiateInterview,
  declineInterview,
} from "@/api/applications";
import type { Interview } from "@/api/applications";

const interview = ref<Partial<Interview>>({
  status: "pending",
  interviewType: "offline",
});

const isNegotiating = ref(false);
const proposedTime = ref("");
const negotiateNote = ref("");
const isProcessing = ref(false);

let interviewId = "";

onLoad((options) => {
  interviewId = options?.id || "";
  if (interviewId) {
    fetchDetail();
  }
});

async function fetchDetail() {
  try {
    const detail = await getInterviewDetail(interviewId);
    interview.value = detail;
    uni.setNavigationBarTitle({ title: "面试详情" });
  } catch {}
}

const statusText = computed(() => {
  const map: Record<string, string> = {
    pending: "等待您确认面试时间",
    confirmed: "面试已确认",
    negotiating: "协商时间中",
    declined: "已婉拒此次面试",
    completed: "面试已完成",
  };
  return map[interview.value.status || "pending"] || "";
});

const statusIcon = computed(() => {
  const map: Record<string, string> = {
    pending: "⏰",
    confirmed: "✅",
    negotiating: "🔄",
    declined: "❌",
    completed: "🎉",
  };
  return map[interview.value.status || "pending"] || "⏰";
});

const interviewTypeText = computed(() => {
  const map: Record<string, string> = {
    online: "视频面试",
    offline: "现场面试",
    phone: "电话面试",
  };
  return map[interview.value.interviewType || "offline"] || "现场面试";
});

async function handleConfirm() {
  if (isProcessing.value) return;
  isProcessing.value = true;
  try {
    await confirmInterview(interviewId);
    interview.value.status = "confirmed";
    uni.showToast({ title: "已确认参加！", icon: "success" });
  } finally {
    isProcessing.value = false;
  }
}

async function handleNegotiateSubmit() {
  if (!proposedTime.value) {
    uni.showToast({ title: "请选择期望时间", icon: "none" });
    return;
  }
  isProcessing.value = true;
  try {
    await negotiateInterview(interviewId, proposedTime.value, negotiateNote.value);
    interview.value.status = "negotiating";
    isNegotiating.value = false;
    uni.showToast({ title: "协商申请已提交", icon: "success" });
  } finally {
    isProcessing.value = false;
  }
}

async function handleDecline() {
  uni.showModal({
    title: "婉拒面试",
    content: "确定婉拒此次面试邀请吗？",
    confirmText: "确定婉拒",
    confirmColor: "#ff4d4f",
    success: async (res) => {
      if (res.confirm) {
        await declineInterview(interviewId);
        interview.value.status = "declined";
        uni.showToast({ title: "已婉拒", icon: "none" });
      }
    },
  });
}

function handleChat() {
  uni.navigateTo({
    url: `/pages/chat/index?company=${interview.value.company}`,
  });
}

function copyLink() {
  if (interview.value.meetingLink) {
    uni.setClipboardData({
      data: interview.value.meetingLink,
      success: () => uni.showToast({ title: "链接已复制", icon: "success" }),
    });
  }
}
</script>

<style lang="scss" scoped>
.page-container {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f5f5f5;
}

.content-scroll {
  flex: 1;
}

.status-banner {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 32rpx 40rpx;
  margin-bottom: 16rpx;

  &--pending { background: #fff7e6; }
  &--confirmed { background: #e8f7ee; }
  &--negotiating { background: #e6f0ff; }
  &--declined { background: #f5f5f5; }
  &--completed { background: #e6f0ff; }

  &__icon { font-size: 40rpx; }

  &__text {
    font-size: 30rpx;
    font-weight: 600;

    .status-banner--pending & { color: #fa8c16; }
    .status-banner--confirmed & { color: #1a9b4e; }
    .status-banner--negotiating & { color: #1677ff; }
    .status-banner--declined & { color: #999; }
    .status-banner--completed & { color: #1677ff; }
  }
}

.info-card {
  background: #fff;
  border-radius: 16rpx;
  margin: 0 24rpx 16rpx;
  padding: 32rpx;

  &__title {
    display: block;
    font-size: 30rpx;
    font-weight: 700;
    color: #1a1a1a;
    margin-bottom: 24rpx;
  }
}

.info-row {
  display: flex;
  align-items: flex-start;
  padding: 20rpx 0;
  border-bottom: 1rpx solid #f5f5f5;

  &:last-child { border-bottom: none; }

  &__label {
    font-size: 26rpx;
    color: #999;
    width: 160rpx;
    flex-shrink: 0;
  }

  &__value {
    flex: 1;
    font-size: 28rpx;
    color: #333;
    line-height: 1.5;

    &.highlight {
      color: #1677ff;
      font-weight: 600;
    }

    &--link {
      color: #1677ff;
      text-decoration: underline;
    }
  }
}

.tip-card {
  background: #fffbe6;
  border-radius: 16rpx;
  margin: 0 24rpx 16rpx;
  padding: 24rpx 32rpx;
  border-left: 6rpx solid #faad14;

  &__text {
    font-size: 26rpx;
    color: #7c4700;
    line-height: 1.7;
  }
}

.negotiate-card {
  background: #fff;
  border-radius: 16rpx;
  margin: 0 24rpx 16rpx;
  padding: 32rpx;

  &__title {
    display: block;
    font-size: 30rpx;
    font-weight: 700;
    color: #1a1a1a;
    margin-bottom: 24rpx;
  }
}

.form-row {
  display: flex;
  align-items: center;
  padding: 16rpx 0;
  border-bottom: 1rpx solid #f5f5f5;

  &__label {
    font-size: 26rpx;
    color: #666;
    width: 160rpx;
    flex-shrink: 0;
  }

  &__picker {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
}

.form-textarea-row {
  padding: 16rpx 0;
}

.negotiate-textarea {
  width: 100%;
  min-height: 120rpx;
  font-size: 26rpx;
  color: #333;
  margin-top: 12rpx;
}

.negotiate-actions {
  display: flex;
  gap: 20rpx;
  margin-top: 24rpx;
}

.btn-sm {
  flex: 1;
  height: 80rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 40rpx;

  text {
    font-size: 28rpx;
    font-weight: 600;
  }

  &--cancel {
    border: 2rpx solid #e0e0e0;
    text { color: #666; }
  }

  &--confirm {
    background: #1677ff;
    text { color: #fff; }
  }
}

.value-text {
  font-size: 26rpx;
  color: #333;
}

.placeholder {
  font-size: 26rpx;
  color: #ccc;
}

.arrow {
  font-size: 36rpx;
  color: #ccc;
}

.bottom-bar {
  background: #fff;
  border-top: 1rpx solid #f0f0f0;
  padding: 24rpx 32rpx;
  padding-bottom: calc(24rpx + env(safe-area-inset-bottom));
  display: flex;
  align-items: center;
  gap: 20rpx;

  &__btn {
    flex: 1;
    height: 88rpx;
    border-radius: 44rpx;
    display: flex;
    align-items: center;
    justify-content: center;

    text {
      font-size: 28rpx;
      font-weight: 600;
    }

    &--confirm {
      background: #1677ff;
      text { color: #fff; }
    }

    &--negotiate {
      border: 2rpx solid #1677ff;
      text { color: #1677ff; }
    }

    &--decline {
      border: 2rpx solid #e0e0e0;
      text { color: #999; }
    }

    &--chat {
      background: #1677ff;
      text { color: #fff; }
    }
  }

  &__info {
    flex: 1;
  }

  &__info-text {
    font-size: 26rpx;
    color: #1a9b4e;
  }
}
</style>
