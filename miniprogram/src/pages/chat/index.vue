<script setup lang="ts">
import { ref, nextTick } from 'vue'
import { onLoad, onUnload } from '@dcloudio/uni-app'
import { conversationsApi } from '../../api/conversations'
import { useAuthStore } from '../../stores/auth'
import { useAccessibilityStore } from '../../stores/accessibility'

const authStore = useAuthStore()
const a11y = useAccessibilityStore()

const conversationId = ref('')
const pageTitle = ref('聊天')
const messages = ref<any[]>([])
const inputText = ref('')
const loading = ref(false)
const sending = ref(false)
const loadingOlder = ref(false)
const hasMore = ref(true)
const page = ref(1)
const pageSize = 20
const scrollToId = ref('')
let pollTimer: any = null

onLoad((options) => {
  conversationId.value = options?.id || ''
  if (options?.title) pageTitle.value = decodeURIComponent(options.title)
  if (conversationId.value) {
    loadMessages(true)
    startPolling()
  }
})

onUnload(() => {
  if (pollTimer) clearInterval(pollTimer)
})

function startPolling() {
  pollTimer = setInterval(() => {
    loadNewMessages()
  }, 5000)
}

async function loadMessages(reset = false) {
  if (loading.value) return
  loading.value = true
  if (reset) {
    page.value = 1
    hasMore.value = true
  }
  try {
    const res = await conversationsApi.messages(conversationId.value, {
      page: page.value,
      page_size: pageSize,
    })
    const list: any[] = Array.isArray(res) ? res : (res as any).items || []
    if (reset) {
      messages.value = list.reverse()
      page.value++
      scrollToBottom()
    } else {
      const reversed = list.reverse()
      messages.value = [...reversed, ...messages.value]
      if (list.length < pageSize) hasMore.value = false
      else page.value++
    }
  } catch (_e) { } finally {
    loading.value = false
  }
}

async function loadNewMessages() {
  if (!conversationId.value) return
  try {
    const res = await conversationsApi.messages(conversationId.value, {
      page: 1,
      page_size: 50,
    })
    const list: any[] = Array.isArray(res) ? res : (res as any).items || []
    const reversed = list.reverse()
    const lastId = messages.value[messages.value.length - 1]?.id
    const newMsgs = reversed.filter((m: any) => m.id !== lastId && !messages.value.find(x => x.id === m.id))
    if (newMsgs.length > 0) {
      messages.value.push(...newMsgs)
      scrollToBottom()
    }
  } catch (_e) { }
}

async function loadOlderMessages() {
  if (loadingOlder.value || !hasMore.value) return
  loadingOlder.value = true
  try {
    const res = await conversationsApi.messages(conversationId.value, {
      page: page.value,
      page_size: pageSize,
    })
    const list: any[] = Array.isArray(res) ? res : (res as any).items || []
    const reversed = list.reverse()
    messages.value = [...reversed, ...messages.value]
    if (list.length < pageSize) hasMore.value = false
    else page.value++
  } catch (_e) { } finally {
    loadingOlder.value = false
  }
}

async function sendMessage() {
  const text = inputText.value.trim()
  if (!text || sending.value) return
  sending.value = true
  const tempMsg = {
    id: 'temp_' + Date.now(),
    content: text,
    type: 'TEXT',
    sender_type: 'USER',
    created_at: new Date().toISOString(),
    is_temp: true,
  }
  messages.value.push(tempMsg)
  inputText.value = ''
  scrollToBottom()
  try {
    const res = await conversationsApi.send(conversationId.value, text)
    const idx = messages.value.findIndex(m => m.id === tempMsg.id)
    if (idx !== -1) messages.value[idx] = { ...res, is_temp: false }
  } catch {
    messages.value = messages.value.filter(m => m.id !== tempMsg.id)
    inputText.value = text
  } finally {
    sending.value = false
  }
}

function scrollToBottom() {
  nextTick(() => {
    if (messages.value.length > 0) {
      scrollToId.value = 'msg_' + messages.value[messages.value.length - 1].id
    }
  })
}

function isMyMessage(msg: any): boolean {
  return msg.sender_type === 'USER'
}

function isSystemMessage(msg: any): boolean {
  return msg.type === 'SYSTEM'
}

function formatTime(ts: string): string {
  if (!ts) return ''
  const d = new Date(ts)
  const now = new Date()
  const isToday = d.toDateString() === now.toDateString()
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  if (isToday) return hh + ':' + mm
  return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + hh + ':' + mm
}

function shouldShowTime(idx: number): boolean {
  if (idx === 0) return true
  const prev = messages.value[idx - 1]
  const cur = messages.value[idx]
  if (!prev || !cur) return false
  return new Date(cur.created_at).getTime() - new Date(prev.created_at).getTime() > 5 * 60 * 1000
}
</script>

<template>
  <view class="page" :style="a11y.rootStyle">
    <scroll-view
      scroll-y
      class="messages-scroll"
      :scroll-into-view="scrollToId"
      :scroll-with-animation="true"
      @scrolltoupper="loadOlderMessages"
    >
      <view class="messages-wrap">
        <view v-if="loadingOlder" class="loading-older">
          <text>加载更多...</text>
        </view>
        <view v-if="!hasMore && messages.length > 0" class="no-more-msg">
          <text>已显示全部消息</text>
        </view>

        <view v-for="(msg, idx) in messages" :key="msg.id" :id="'msg_' + msg.id">
          <view v-if="shouldShowTime(idx)" class="time-separator">
            <text>{{ formatTime(msg.created_at) }}</text>
          </view>

          <view v-if="isSystemMessage(msg)" class="system-msg">
            <text>{{ msg.content }}</text>
          </view>

          <view v-else class="msg-row" :class="{ 'my-msg': isMyMessage(msg) }">
            <view v-if="!isMyMessage(msg)" class="msg-avatar">
              <text class="avatar-text">HR</text>
            </view>
            <view class="msg-bubble" :class="isMyMessage(msg) ? 'bubble-mine' : 'bubble-theirs'">
              <text class="bubble-text">{{ msg.content }}</text>
            </view>
            <view v-if="isMyMessage(msg)" class="msg-avatar my-avatar">
              <text class="avatar-text">我</text>
            </view>
          </view>
        </view>

        <view class="bottom-padding" />
      </view>
    </scroll-view>

    <view class="input-area">
      <view class="input-wrap">
        <input
          v-model="inputText"
          class="msg-input"
          placeholder="请输入消息..."
          placeholder-class="ph"
          confirm-type="send"
          :disabled="sending"
          @confirm="sendMessage"
        />
      </view>
      <button
        class="send-btn"
        :disabled="!inputText.trim() || sending"
        @tap="sendMessage"
      >
        发送
      </button>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: #F5F6FA;
}
.messages-scroll { flex: 1; overflow: hidden; }
.messages-wrap { padding: 16rpx; min-height: 100%; }
.loading-older, .no-more-msg {
  text-align: center;
  padding: 20rpx;
  text { font-size: calc(22rpx * var(--font-scale)); color: #ccc; }
}
.time-separator {
  text-align: center;
  padding: 16rpx 0;
  text { font-size: calc(20rpx * var(--font-scale)); color: #bbb; background: rgba(0,0,0,0.05); padding: 4rpx 16rpx; border-radius: 20rpx; }
}
.system-msg {
  text-align: center;
  padding: 8rpx 24rpx;
  text { font-size: calc(22rpx * var(--font-scale)); color: #999; background: rgba(0,0,0,0.05); padding: 8rpx 20rpx; border-radius: 16rpx; }
}
.msg-row {
  display: flex;
  align-items: flex-end;
  gap: 12rpx;
  margin-bottom: 20rpx;
  &.my-msg { flex-direction: row-reverse; }
}
.msg-avatar {
  width: 72rpx;
  height: 72rpx;
  border-radius: 50%;
  background: #E5E5E5;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  &.my-avatar { background: #4B7BEC; .avatar-text { color: #fff; } }
}
.avatar-text { font-size: calc(20rpx * var(--font-scale)); color: #666; font-weight: 600; }
.msg-bubble {
  max-width: 64%;
  padding: 20rpx 24rpx;
  border-radius: 20rpx;
  line-height: 1.6;
  &.bubble-mine { background: #4B7BEC; border-bottom-right-radius: 4rpx; }
  &.bubble-theirs { background: #fff; border-bottom-left-radius: 4rpx; box-shadow: 0 2rpx 8rpx rgba(0,0,0,0.06); }
}
.bubble-text {
  font-size: calc(28rpx * var(--font-scale));
  line-height: 1.6;
  color: #fff;
  .bubble-theirs & { color: #1a1a1a; }
}
.bottom-padding { height: 20rpx; }
.input-area {
  display: flex;
  align-items: center;
  padding: 16rpx 24rpx;
  background: #fff;
  border-top: 1rpx solid #eee;
  gap: 12rpx;
}
.input-wrap { flex: 1; background: #F5F6FA; border-radius: 36rpx; overflow: hidden; }
.msg-input { height: 72rpx; padding: 0 24rpx; font-size: calc(28rpx * var(--font-scale)); color: #1a1a1a; width: 100%; }
.ph { color: #bbb; }
.send-btn {
  height: 72rpx;
  padding: 0 28rpx;
  background: #4B7BEC;
  color: #fff;
  border-radius: 36rpx;
  font-size: calc(28rpx * var(--font-scale));
  font-weight: 500;
  border: none;
  flex-shrink: 0;
  min-height: 88rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  &[disabled] { background: #ccc; opacity: 1; }
}
</style>
