<template>
  <view class="page-container">
    <!-- Tab 切换 -->
    <view class="msg-tabs">
      <view
        v-for="tab in tabs"
        :key="tab.key"
        class="msg-tab"
        :class="{ active: activeTab === tab.key }"
        @tap="switchTab(tab.key)"
      >
        <text class="msg-tab__label">{{ tab.label }}</text>
        <view v-if="tab.unread > 0" class="msg-tab__badge">
          <text>{{ tab.unread > 99 ? '99+' : tab.unread }}</text>
        </view>
      </view>
    </view>

    <!-- HR 对话列表 -->
    <scroll-view
      v-if="activeTab === 'chat'"
      scroll-y
      class="content-scroll"
      @scrolltolower="loadMore"
    >
      <view v-if="conversations.length === 0 && !isLoading" class="empty-state">
        <text class="empty-state__icon">💬</text>
        <text class="empty-state__text">暂无对话</text>
        <text class="empty-state__hint">投递职位后可与HR直接沟通</text>
      </view>
      <view v-else class="conversation-list">
        <view
          v-for="conv in conversations"
          :key="conv.id"
          class="conv-item"
          @tap="handleConvTap(conv)"
        >
          <view class="conv-item__avatar-wrap">
            <image
              v-if="conv.companyLogo"
              :src="conv.companyLogo"
              mode="aspectFill"
              class="conv-item__avatar"
            />
            <view v-else class="conv-item__avatar-placeholder">
              <text>{{ conv.companyName?.charAt(0) }}</text>
            </view>
            <view v-if="conv.unreadCount > 0" class="conv-item__unread-dot" />
          </view>
          <view class="conv-item__content">
            <view class="conv-item__row1">
              <text class="conv-item__company">{{ conv.companyName }}</text>
              <text class="conv-item__time">{{ formatTime(conv.lastMessageAt) }}</text>
            </view>
            <view class="conv-item__row2">
              <text class="conv-item__preview">{{ conv.lastMessage }}</text>
              <view v-if="conv.unreadCount > 0" class="conv-item__badge">
                <text>{{ conv.unreadCount > 99 ? '99+' : conv.unreadCount }}</text>
              </view>
            </view>
            <text class="conv-item__job">招聘岗位：{{ conv.jobTitle }}</text>
          </view>
        </view>
      </view>
    </scroll-view>

    <!-- 面试通知列表 -->
    <scroll-view
      v-if="activeTab === 'interview'"
      scroll-y
      class="content-scroll"
    >
      <view v-if="interviews.length === 0 && !isLoading" class="empty-state">
        <text class="empty-state__icon">📅</text>
        <text class="empty-state__text">暂无面试通知</text>
        <text class="empty-state__hint">收到面试邀请后会在此显示</text>
      </view>
      <view v-else class="interview-list">
        <view
          v-for="item in interviews"
          :key="item.id"
          class="interview-item"
          @tap="handleInterviewTap(item.id)"
        >
          <view class="interview-item__header">
            <image
              v-if="item.companyLogo"
              :src="item.companyLogo"
              mode="aspectFill"
              class="interview-item__logo"
            />
            <view class="interview-item__info">
              <text class="interview-item__company">{{ item.company }}</text>
              <text class="interview-item__job">{{ item.jobTitle }}</text>
            </view>
            <view
              class="interview-item__status"
              :class="`status-${item.status}`"
            >
              <text>{{ interviewStatusText(item.status) }}</text>
            </view>
          </view>
          <view class="interview-item__detail">
            <text class="interview-item__time">
              🕐 {{ item.scheduledAt }}
            </text>
            <text class="interview-item__type">
              {{ item.interviewType === 'online' ? '🖥 视频面试' : item.interviewType === 'phone' ? '📞 电话面试' : '🏢 现场面试' }}
            </text>
          </view>
          <view v-if="item.status === 'pending'" class="interview-item__actions">
            <view class="interview-action-btn interview-action-btn--confirm" @tap.stop="handleConfirmInterview(item.id)">
              <text>确认参加</text>
            </view>
            <view class="interview-action-btn interview-action-btn--negotiate" @tap.stop="handleInterviewTap(item.id)">
              <text>协商时间</text>
            </view>
            <view class="interview-action-btn interview-action-btn--decline" @tap.stop="handleDeclineInterview(item.id)">
              <text>婉拒</text>
            </view>
          </view>
        </view>
      </view>
    </scroll-view>

    <!-- 系统通知列表 -->
    <scroll-view
      v-if="activeTab === 'system'"
      scroll-y
      class="content-scroll"
    >
      <view v-if="systemNotifs.length === 0 && !isLoading" class="empty-state">
        <text class="empty-state__icon">🔔</text>
        <text class="empty-state__text">暂无系统通知</text>
      </view>
      <view v-else class="notif-list">
        <view
          v-for="notif in systemNotifs"
          :key="notif.id"
          class="notif-item"
          :class="{ unread: !notif.isRead }"
          @tap="handleNotifTap(notif)"
        >
          <view class="notif-item__icon-wrap" :class="`notif-icon--${notif.type}`">
            <text class="notif-item__icon">{{ notifIcon(notif.type) }}</text>
          </view>
          <view class="notif-item__content">
            <view class="notif-item__row1">
              <text class="notif-item__title">{{ notif.title }}</text>
              <text class="notif-item__time">{{ formatTime(notif.createdAt) }}</text>
            </view>
            <text class="notif-item__body">{{ notif.content }}</text>
          </view>
          <view v-if="!notif.isRead" class="notif-item__dot" />
        </view>
      </view>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from "vue";
import { onShow } from "@dcloudio/uni-app";
import {
  getConversations,
  getSystemNotifications,
  markNotificationRead,
} from "@/api/messages";
import { getInterviews, confirmInterview, declineInterview } from "@/api/applications";
import type { Conversation, SystemNotification } from "@/api/messages";
import type { Interview } from "@/api/applications";

const activeTab = ref<"chat" | "interview" | "system">("chat");
const isLoading = ref(false);

const tabs = reactive([
  { key: "chat" as const, label: "HR对话", unread: 0 },
  { key: "interview" as const, label: "面试通知", unread: 0 },
  { key: "system" as const, label: "系统通知", unread: 0 },
]);

const conversations = ref<Conversation[]>([]);
const interviews = ref<Interview[]>([]);
const systemNotifs = ref<SystemNotification[]>([]);

async function loadConversations() {
  try {
    const result = await getConversations();
    conversations.value = result.list;
    tabs[0].unread = result.list.reduce((sum, c) => sum + c.unreadCount, 0);
  } catch {}
}

async function loadInterviews() {
  try {
    const result = await getInterviews();
    interviews.value = result.list;
    tabs[1].unread = result.list.filter((i) => i.status === "pending").length;
  } catch {}
}

async function loadSystemNotifs() {
  try {
    const result = await getSystemNotifications();
    systemNotifs.value = result.list;
    tabs[2].unread = result.list.filter((n) => !n.isRead).length;
  } catch {}
}

function switchTab(key: "chat" | "interview" | "system") {
  activeTab.value = key;
  if (key === "chat" && conversations.value.length === 0) loadConversations();
  if (key === "interview" && interviews.value.length === 0) loadInterviews();
  if (key === "system" && systemNotifs.value.length === 0) loadSystemNotifs();
}

function handleConvTap(conv: Conversation) {
  uni.navigateTo({
    url: `/pages/chat/index?conversationId=${conv.id}&company=${conv.companyName}`,
  });
}

function handleInterviewTap(interviewId: string) {
  uni.navigateTo({ url: `/pages/interview/index?id=${interviewId}` });
}

async function handleConfirmInterview(interviewId: string) {
  await confirmInterview(interviewId);
  uni.showToast({ title: "已确认参加", icon: "success" });
  loadInterviews();
}

async function handleDeclineInterview(interviewId: string) {
  uni.showModal({
    title: "婉拒面试",
    content: "确定婉拒此次面试邀请？",
    success: async (res) => {
      if (res.confirm) {
        await declineInterview(interviewId);
        uni.showToast({ title: "已婉拒", icon: "none" });
        loadInterviews();
      }
    },
  });
}

async function handleNotifTap(notif: SystemNotification) {
  if (!notif.isRead) {
    await markNotificationRead(notif.id);
    notif.isRead = true;
    tabs[2].unread = Math.max(0, tabs[2].unread - 1);
  }
  if (notif.link) {
    uni.navigateTo({ url: notif.link });
  }
}

function loadMore() {
  // 分页加载
}

function formatTime(dateStr: string): string {
  if (!dateStr) return "";
  const now = new Date();
  const date = new Date(dateStr);
  const diff = now.getTime() - date.getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  if (days === 0) {
    return `${date.getHours().toString().padStart(2, "0")}:${date.getMinutes().toString().padStart(2, "0")}`;
  } else if (days === 1) {
    return "昨天";
  } else if (days < 7) {
    return `${days}天前`;
  } else {
    return `${date.getMonth() + 1}/${date.getDate()}`;
  }
}

function interviewStatusText(status: string): string {
  const map: Record<string, string> = {
    pending: "待确认",
    confirmed: "已确认",
    negotiating: "协商中",
    declined: "已婉拒",
    completed: "已完成",
  };
  return map[status] || status;
}

function notifIcon(type: string): string {
  const map: Record<string, string> = {
    review: "📋",
    interview: "📅",
    application: "📨",
    system: "🔔",
  };
  return map[type] || "🔔";
}

onShow(() => {
  loadConversations();
  loadInterviews();
  loadSystemNotifs();
});
</script>

<style lang="scss" scoped>
.page-container {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f5f5f5;
}

.msg-tabs {
  display: flex;
  background: #ffffff;
  border-bottom: 1rpx solid #f0f0f0;
}

.msg-tab {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8rpx;
  height: 88rpx;
  position: relative;

  &.active {
    &::after {
      content: "";
      position: absolute;
      bottom: 0;
      left: 50%;
      transform: translateX(-50%);
      width: 60rpx;
      height: 4rpx;
      background: #1677ff;
      border-radius: 2rpx;
    }
  }

  &__label {
    font-size: 28rpx;
    color: #666;

    .active & {
      color: #1677ff;
      font-weight: 600;
    }
  }

  &__badge {
    min-width: 32rpx;
    height: 32rpx;
    background: #ff4d4f;
    border-radius: 16rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0 8rpx;

    text {
      font-size: 18rpx;
      color: #fff;
    }
  }
}

.content-scroll {
  flex: 1;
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
    font-size: 30rpx;
    color: #333;
    font-weight: 600;
  }

  &__hint {
    font-size: 26rpx;
    color: #999;
  }
}

/* 会话列表 */
.conv-item {
  display: flex;
  align-items: center;
  gap: 24rpx;
  background: #fff;
  padding: 28rpx 32rpx;
  border-bottom: 1rpx solid #f5f5f5;

  &__avatar-wrap {
    position: relative;
    flex-shrink: 0;
  }

  &__avatar {
    width: 96rpx;
    height: 96rpx;
    border-radius: 48rpx;
  }

  &__avatar-placeholder {
    width: 96rpx;
    height: 96rpx;
    border-radius: 48rpx;
    background: #1677ff;
    display: flex;
    align-items: center;
    justify-content: center;

    text {
      font-size: 36rpx;
      color: #fff;
      font-weight: 700;
    }
  }

  &__unread-dot {
    position: absolute;
    top: 0;
    right: 0;
    width: 20rpx;
    height: 20rpx;
    background: #ff4d4f;
    border-radius: 50%;
    border: 3rpx solid #fff;
  }

  &__content {
    flex: 1;
    min-width: 0;
  }

  &__row1,
  &__row2 {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8rpx;
  }

  &__company {
    font-size: 30rpx;
    font-weight: 600;
    color: #1a1a1a;
  }

  &__time {
    font-size: 22rpx;
    color: #999;
  }

  &__preview {
    font-size: 26rpx;
    color: #666;
    flex: 1;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    margin-right: 16rpx;
  }

  &__badge {
    min-width: 36rpx;
    height: 36rpx;
    background: #ff4d4f;
    border-radius: 18rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0 10rpx;
    flex-shrink: 0;

    text {
      font-size: 20rpx;
      color: #fff;
    }
  }

  &__job {
    font-size: 22rpx;
    color: #999;
    display: block;
  }
}

/* 面试列表 */
.interview-item {
  background: #fff;
  border-radius: 16rpx;
  margin: 16rpx 24rpx;
  padding: 28rpx;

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

  &__info {
    flex: 1;
  }

  &__company {
    display: block;
    font-size: 30rpx;
    font-weight: 600;
    color: #1a1a1a;
    margin-bottom: 6rpx;
  }

  &__job {
    display: block;
    font-size: 24rpx;
    color: #666;
  }

  &__status {
    padding: 8rpx 20rpx;
    border-radius: 32rpx;
    font-size: 24rpx;

    &.status-pending {
      background: #fff7e6;
      color: #fa8c16;
    }
    &.status-confirmed {
      background: #e8f7ee;
      color: #1a9b4e;
    }
    &.status-declined {
      background: #f5f5f5;
      color: #999;
    }
    &.status-completed {
      background: #e6f0ff;
      color: #1677ff;
    }
  }

  &__detail {
    display: flex;
    align-items: center;
    gap: 32rpx;
    margin-bottom: 20rpx;
  }

  &__time,
  &__type {
    font-size: 26rpx;
    color: #333;
  }

  &__actions {
    display: flex;
    gap: 16rpx;
  }
}

.interview-action-btn {
  flex: 1;
  height: 72rpx;
  border-radius: 36rpx;
  display: flex;
  align-items: center;
  justify-content: center;

  text {
    font-size: 26rpx;
    font-weight: 600;
  }

  &--confirm {
    background: #1677ff;

    text {
      color: #fff;
    }
  }

  &--negotiate {
    border: 2rpx solid #1677ff;

    text {
      color: #1677ff;
    }
  }

  &--decline {
    border: 2rpx solid #ddd;

    text {
      color: #999;
    }
  }
}

/* 系统通知 */
.notif-item {
  display: flex;
  align-items: flex-start;
  gap: 20rpx;
  background: #fff;
  padding: 28rpx 32rpx;
  border-bottom: 1rpx solid #f5f5f5;
  position: relative;

  &.unread {
    background: #f8faff;
  }

  &__icon-wrap {
    width: 72rpx;
    height: 72rpx;
    border-radius: 36rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;

    &.notif-icon--review { background: #e6f0ff; }
    &.notif-icon--interview { background: #fff7e6; }
    &.notif-icon--application { background: #e8f7ee; }
    &.notif-icon--system { background: #f5f5f5; }
  }

  &__icon {
    font-size: 32rpx;
  }

  &__content {
    flex: 1;
    min-width: 0;
  }

  &__row1 {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8rpx;
  }

  &__title {
    font-size: 28rpx;
    font-weight: 600;
    color: #1a1a1a;
  }

  &__time {
    font-size: 22rpx;
    color: #999;
  }

  &__body {
    font-size: 26rpx;
    color: #666;
    line-height: 1.5;
    display: block;
  }

  &__dot {
    position: absolute;
    top: 32rpx;
    right: 32rpx;
    width: 16rpx;
    height: 16rpx;
    background: #ff4d4f;
    border-radius: 50%;
  }
}
</style>
