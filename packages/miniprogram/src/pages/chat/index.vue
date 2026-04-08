<template>
  <view class="chat-page">
    <!-- 消息列表 -->
    <scroll-view
      scroll-y
      class="msg-list"
      :scroll-top="scrollTop"
      :scroll-into-view="scrollIntoView"
      scroll-with-animation
    >
      <view class="msg-list__inner">
        <view
          v-for="msg in messages"
          :key="msg.id"
          :id="`msg-${msg.id}`"
          class="msg-item"
          :class="msg.senderType === 'user' ? 'msg-item--right' : 'msg-item--left'"
        >
          <!-- 对方头像（左侧） -->
          <view v-if="msg.senderType === 'hr'" class="msg-item__avatar">
            <text class="msg-item__avatar-text">HR</text>
          </view>

          <view class="msg-item__bubble-wrap">
            <!-- 文字消息 -->
            <view
              v-if="msg.contentType === 'text'"
              class="msg-item__bubble"
              :class="msg.senderType === 'user' ? 'bubble--user' : 'bubble--hr'"
            >
              <text class="msg-item__text">{{ msg.content }}</text>
            </view>

            <!-- 图片消息 -->
            <image
              v-else-if="msg.contentType === 'image'"
              :src="msg.fileUrl"
              mode="widthFix"
              class="msg-item__image"
              @tap="previewImage(msg.fileUrl!)"
            />

            <text class="msg-item__time">{{ formatTime(msg.createdAt) }}</text>
          </view>

          <!-- 自己头像（右侧） -->
          <view v-if="msg.senderType === 'user'" class="msg-item__avatar msg-item__avatar--self">
            <text class="msg-item__avatar-text">我</text>
          </view>
        </view>

        <!-- 底部占位（保证最新消息可见） -->
        <view id="msg-bottom" style="height: 40rpx;" />
      </view>
    </scroll-view>

    <!-- 输入区域 -->
    <view class="input-bar" :style="{ paddingBottom: keyboardHeight + 'px' }">
      <view class="input-bar__main">
        <!-- 快捷短语按钮 -->
        <view class="input-bar__btn" @tap="togglePhrasePanel">
          <text class="input-bar__btn-icon">⚡</text>
        </view>

        <!-- 输入框 -->
        <input
          class="input-bar__input"
          type="text"
          v-model="inputText"
          placeholder="输入消息..."
          placeholder-class="placeholder"
          confirm-type="send"
          @confirm="handleSend"
          @focus="handleFocus"
          @blur="handleBlur"
          :adjust-position="false"
        />

        <!-- 图片发送 -->
        <view class="input-bar__btn" @tap="handleSendImage">
          <text class="input-bar__btn-icon">🖼</text>
        </view>

        <!-- 发送按钮 -->
        <view
          class="input-bar__send"
          :class="{ active: inputText.trim().length > 0 }"
          @tap="handleSend"
        >
          <text class="input-bar__send-text">发送</text>
        </view>
      </view>

      <!-- 快捷短语面板 -->
      <view v-if="showPhrasePanel" class="phrase-panel">
        <text class="phrase-panel__title">快捷短语</text>
        <view class="phrase-grid">
          <view
            v-for="phrase in quickPhrases"
            :key="phrase"
            class="phrase-item"
            @tap="usePhrase(phrase)"
          >
            <text>{{ phrase }}</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, nextTick, onMounted, onUnmounted } from "vue";
import { onLoad, onShow } from "@dcloudio/uni-app";
import {
  getChatMessages,
  sendMessage,
  markConversationRead,
  getQuickPhrases,
} from "@/api/messages";
import { uploadFile } from "@/api/auth";
import type { ChatMessage } from "@/api/messages";

let conversationId = "";
const companyName = ref("");

const messages = ref<ChatMessage[]>([]);
const inputText = ref("");
const scrollIntoView = ref("msg-bottom");
const scrollTop = ref(0);
const keyboardHeight = ref(0);
const showPhrasePanel = ref(false);
const isLoading = ref(false);

const quickPhrases = ref([
  "您好，我对这个职位很感兴趣",
  "请问这个职位适合残疾人求职吗？",
  "公司有无障碍停车位吗？",
  "请问什么时候方便面试？",
  "感谢您的回复",
  "我有相关工作经验，想进一步了解",
  "请问薪资待遇是否可以商量？",
  "好的，我知道了，谢谢！",
]);

onLoad((options) => {
  conversationId = options?.conversationId || "";
  companyName.value = options?.company || "HR";
  uni.setNavigationBarTitle({ title: companyName.value });

  if (conversationId) {
    loadMessages();
    markConversationRead(conversationId).catch(() => {});
  }
});

async function loadMessages() {
  isLoading.value = true;
  try {
    const result = await getChatMessages(conversationId);
    messages.value = result.list.reverse();
    scrollToBottom();
  } finally {
    isLoading.value = false;
  }
}

function scrollToBottom() {
  nextTick(() => {
    scrollIntoView.value = "";
    nextTick(() => {
      scrollIntoView.value = "msg-bottom";
    });
  });
}

async function handleSend() {
  const text = inputText.value.trim();
  if (!text) return;

  inputText.value = "";

  // 乐观更新：先插入临时消息
  const tempMsg: ChatMessage = {
    id: `temp-${Date.now()}`,
    conversationId,
    senderId: "me",
    senderType: "user",
    content: text,
    contentType: "text",
    createdAt: new Date().toISOString(),
    isRead: false,
  };
  messages.value.push(tempMsg);
  scrollToBottom();

  try {
    const sent = await sendMessage(conversationId, text);
    // 替换临时消息
    const idx = messages.value.findIndex((m) => m.id === tempMsg.id);
    if (idx > -1) {
      messages.value.splice(idx, 1, sent);
    }
  } catch {
    // 发送失败，移除临时消息
    messages.value = messages.value.filter((m) => m.id !== tempMsg.id);
    uni.showToast({ title: "发送失败", icon: "none" });
  }
}

async function handleSendImage() {
  uni.chooseImage({
    count: 1,
    sizeType: ["compressed"],
    sourceType: ["album", "camera"],
    success: async (res) => {
      const path = res.tempFilePaths[0];
      let url = path;
      try {
        url = await uploadFile(path, "image");
      } catch {}

      const tempMsg: ChatMessage = {
        id: `temp-${Date.now()}`,
        conversationId,
        senderId: "me",
        senderType: "user",
        content: "[图片]",
        contentType: "image",
        fileUrl: url,
        createdAt: new Date().toISOString(),
        isRead: false,
      };
      messages.value.push(tempMsg);
      scrollToBottom();

      try {
        const sent = await sendMessage(conversationId, "[图片]", "image", url);
        const idx = messages.value.findIndex((m) => m.id === tempMsg.id);
        if (idx > -1) messages.value.splice(idx, 1, sent);
      } catch {
        messages.value = messages.value.filter((m) => m.id !== tempMsg.id);
      }
    },
  });
}

function previewImage(url: string) {
  uni.previewImage({
    urls: [url],
    current: url,
  });
}

function togglePhrasePanel() {
  showPhrasePanel.value = !showPhrasePanel.value;
  if (showPhrasePanel.value) {
    scrollToBottom();
  }
}

function usePhrase(phrase: string) {
  inputText.value = phrase;
  showPhrasePanel.value = false;
}

function handleFocus(e: { detail: { height: number } }) {
  keyboardHeight.value = e.detail.height;
  scrollToBottom();
}

function handleBlur() {
  keyboardHeight.value = 0;
}

function formatTime(dateStr: string): string {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  return `${date.getHours().toString().padStart(2, "0")}:${date.getMinutes().toString().padStart(2, "0")}`;
}
</script>

<style lang="scss" scoped>
.chat-page {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f0f2f5;
}

.msg-list {
  flex: 1;
  overflow: hidden;

  &__inner {
    padding: 20rpx 24rpx;
  }
}

.msg-item {
  display: flex;
  align-items: flex-end;
  gap: 16rpx;
  margin-bottom: 32rpx;

  &--right {
    flex-direction: row-reverse;
  }

  &__avatar {
    width: 72rpx;
    height: 72rpx;
    border-radius: 36rpx;
    background: #1677ff;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;

    &--self {
      background: #52c41a;
    }
  }

  &__avatar-text {
    font-size: 22rpx;
    color: #fff;
    font-weight: 700;
  }

  &__bubble-wrap {
    display: flex;
    flex-direction: column;
    max-width: 70%;
  }

  &--right &__bubble-wrap {
    align-items: flex-end;
  }

  &__bubble {
    padding: 20rpx 28rpx;
    border-radius: 24rpx;
    max-width: 100%;
    word-break: break-all;

    &.bubble--hr {
      background: #ffffff;
      border-top-left-radius: 4rpx;
    }

    &.bubble--user {
      background: #1677ff;
      border-bottom-right-radius: 4rpx;
    }
  }

  &__text {
    font-size: 30rpx;
    line-height: 1.6;
    color: #333;

    .bubble--user & {
      color: #fff;
    }
  }

  &__image {
    max-width: 400rpx;
    border-radius: 16rpx;
  }

  &__time {
    font-size: 20rpx;
    color: #999;
    margin-top: 8rpx;
  }
}

.input-bar {
  background: #ffffff;
  border-top: 1rpx solid #f0f0f0;
  padding-bottom: env(safe-area-inset-bottom);

  &__main {
    display: flex;
    align-items: center;
    gap: 12rpx;
    padding: 16rpx 24rpx;
  }

  &__btn {
    width: 72rpx;
    height: 72rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  &__btn-icon {
    font-size: 40rpx;
  }

  &__input {
    flex: 1;
    height: 72rpx;
    background: #f5f5f5;
    border-radius: 36rpx;
    padding: 0 24rpx;
    font-size: 28rpx;
    color: #333;
  }

  &__send {
    padding: 0 28rpx;
    height: 72rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 36rpx;
    background: #e0e0e0;
    flex-shrink: 0;

    &.active {
      background: #1677ff;
    }
  }

  &__send-text {
    font-size: 28rpx;
    color: #fff;
    font-weight: 600;
  }
}

.phrase-panel {
  padding: 16rpx 24rpx 24rpx;
  border-top: 1rpx solid #f0f0f0;

  &__title {
    display: block;
    font-size: 24rpx;
    color: #999;
    margin-bottom: 16rpx;
  }
}

.phrase-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}

.phrase-item {
  padding: 14rpx 28rpx;
  background: #f5f5f5;
  border-radius: 32rpx;
  border: 1rpx solid #e0e0e0;

  text {
    font-size: 26rpx;
    color: #333;
  }
}

.placeholder {
  color: #ccc;
  font-size: 28rpx;
}
</style>
