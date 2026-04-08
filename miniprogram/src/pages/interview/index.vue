<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { interviewsApi } from '../../api/interviews'

const interviews = ref<any[]>([])
const loading = ref(false)
const refreshing = ref(false)

// Decline modal state
const showDeclineModal = ref(false)
const declineTarget = ref<any>(null)
const declineReason = ref('')

// Negotiate modal state
const showNegotiateModal = ref(false)
const negotiateTarget = ref<any>(null)
const negotiateDate = ref('')
const negotiateTime = ref('')
const negotiateNote = ref('')

async function loadInterviews() {
  loading.value = true
  try {
    const res = await interviewsApi.list()
    interviews.value = Array.isArray(res) ? res : (res as any).items || []
  } catch (_e) { } finally {
    loading.value = false
    refreshing.value = false
  }
}

async function confirmInterview(interview: any) {
  uni.showModal({
    title: '确认参加',
    content: `确认参加 ${interview.company_name} 的面试？`,
    confirmText: '确认参加',
    success: async (res) => {
      if (res.confirm) {
        try {
          await interviewsApi.confirm(interview.id)
          uni.showToast({ title: '已确认面试', icon: 'success' })
          loadInterviews()
        } catch (_e) { }
      }
    },
  })
}

function openDeclineModal(interview: any) {
  declineTarget.value = interview
  declineReason.value = ''
  showDeclineModal.value = true
}

async function submitDecline() {
  if (!declineReason.value.trim()) {
    uni.showToast({ title: '请填写婉拒原因', icon: 'none' })
    return
  }
  try {
    await interviewsApi.decline(declineTarget.value.id, declineReason.value)
    uni.showToast({ title: '已发送婉拒', icon: 'success' })
    showDeclineModal.value = false
    loadInterviews()
  } catch (_e) { }
}

function openNegotiateModal(interview: any) {
  negotiateTarget.value = interview
  negotiateDate.value = ''
  negotiateTime.value = ''
  negotiateNote.value = ''
  showNegotiateModal.value = true
}

async function submitNegotiate() {
  if (!negotiateDate.value) {
    uni.showToast({ title: '请选择期望时间', icon: 'none' })
    return
  }
  const proposedTime = negotiateTime.value
    ? `${negotiateDate.value} ${negotiateTime.value}`
    : negotiateDate.value
  try {
    await interviewsApi.negotiate(negotiateTarget.value.id, {
      proposed_time: proposedTime,
      note: negotiateNote.value,
    })
    uni.showToast({ title: '协商请求已发送', icon: 'success' })
    showNegotiateModal.value = false
    loadInterviews()
  } catch (_e) { }
}

function shareInterview(interview: any) {
  const typeLabel: Record<string, string> = {
    ONSITE: '现场面试',
    VIDEO: '视频面试',
    PHONE: '电话面试',
  }
  const text = [
    `【面试信息分享】`,
    `公司：${interview.company_name}`,
    `职位：${interview.job_title}`,
    `形式：${typeLabel[interview.type] || interview.type}`,
    `时间：${formatDateTime(interview.scheduled_at)}`,
    interview.location ? `地点：${interview.location}` : '',
    interview.meeting_link ? `链接：${interview.meeting_link}` : '',
    interview.accessibility_arrangements ? `无障碍安排：${interview.accessibility_arrangements}` : '',
  ].filter(Boolean).join('\n')

  uni.setClipboardData({
    data: text,
    success: () => {
      uni.showToast({ title: '面试信息已复制', icon: 'success' })
    },
  })
}

function statusLabel(status: string): string {
  const map: Record<string, string> = {
    PENDING: '待确认',
    CONFIRMED: '已确认',
    COMPLETED: '已完成',
    DECLINED: '已婉拒',
    CANCELLED: '已取消',
  }
  return map[status] || status
}

function statusClass(status: string): string {
  const map: Record<string, string> = {
    PENDING: 'tag-warning',
    CONFIRMED: 'tag-primary',
    COMPLETED: 'tag-success',
    DECLINED: 'tag-danger',
    CANCELLED: 'tag-gray',
  }
  return map[status] || 'tag-gray'
}

function typeLabel(type: string): string {
  const map: Record<string, string> = {
    ONSITE: '🏢 现场面试',
    VIDEO: '📹 视频面试',
    PHONE: '📞 电话面试',
  }
  return map[type] || type
}

function formatDateTime(ts: string): string {
  if (!ts) return '待定'
  const d = new Date(ts)
  return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

function onNegotiateDateChange(e: any) {
  negotiateDate.value = e.detail.value
}

onShow(() => {
  loadInterviews()
})
</script>

<template>
  <view class="page">
    <scroll-view
      scroll-y
      class="list-view"
      refresher-enabled
      :refresher-triggered="refreshing"
      @refresherrefresh="() => { refreshing = true; loadInterviews() }"
    >
      <view v-if="loading && interviews.length === 0" class="loading-state">
        <text>加载中...</text>
      </view>
      <view v-else-if="interviews.length === 0" class="empty-state">
        <text class="empty-icon">📅</text>
        <text class="empty-title">暂无面试通知</text>
        <text class="empty-sub">面试邀请将在这里显示</text>
      </view>

      <view
        v-for="interview in interviews"
        :key="interview.id"
        class="interview-card"
      >
        <!-- Card header: company + status -->
        <view class="card-header">
          <view>
            <text class="company-name">{{ interview.company_name }}</text>
            <text class="job-title">{{ interview.job_title }}</text>
          </view>
          <view class="status-badge" :class="statusClass(interview.status)">
            <text>{{ statusLabel(interview.status) }}</text>
          </view>
        </view>

        <view class="divider" />

        <!-- Interview details -->
        <view class="detail-grid">
          <view class="detail-item">
            <text class="detail-icon">🗓️</text>
            <view>
              <text class="detail-label">面试时间</text>
              <text class="detail-value">{{ formatDateTime(interview.scheduled_at) }}</text>
            </view>
          </view>
          <view class="detail-item">
            <text class="detail-icon">💼</text>
            <view>
              <text class="detail-label">面试形式</text>
              <text class="detail-value">{{ typeLabel(interview.type) }}</text>
            </view>
          </view>
          <view v-if="interview.location" class="detail-item">
            <text class="detail-icon">📍</text>
            <view>
              <text class="detail-label">面试地点</text>
              <text class="detail-value">{{ interview.location }}</text>
            </view>
          </view>
          <view v-if="interview.meeting_link" class="detail-item">
            <text class="detail-icon">🔗</text>
            <view>
              <text class="detail-label">面试链接</text>
              <text class="detail-value link">{{ interview.meeting_link }}</text>
            </view>
          </view>
          <view v-if="interview.interviewer_name" class="detail-item">
            <text class="detail-icon">👤</text>
            <view>
              <text class="detail-label">面试官</text>
              <text class="detail-value">{{ interview.interviewer_name }}</text>
            </view>
          </view>
        </view>

        <!-- Accessibility arrangements -->
        <view v-if="interview.accessibility_arrangements" class="a11y-notice">
          <text class="a11y-icon">♿</text>
          <view>
            <text class="a11y-label">无障碍安排</text>
            <text class="a11y-content">{{ interview.accessibility_arrangements }}</text>
          </view>
        </view>

        <!-- Note from HR -->
        <view v-if="interview.note" class="hr-note">
          <text class="hr-note-label">HR备注：</text>
          <text class="hr-note-content">{{ interview.note }}</text>
        </view>

        <!-- Action buttons for PENDING interviews -->
        <view v-if="interview.status === 'PENDING'" class="action-row">
          <button class="btn-confirm" @tap="confirmInterview(interview)">✓ 确认参加</button>
          <button class="btn-negotiate" @tap="openNegotiateModal(interview)">🕐 协商时间</button>
          <button class="btn-decline" @tap="openDeclineModal(interview)">✗ 不参加</button>
        </view>

        <!-- Share button for confirmed interviews -->
        <view v-if="interview.status === 'CONFIRMED'" class="share-row">
          <button class="btn-share" @tap="shareInterview(interview)">
            📤 安全分享面试信息
          </button>
        </view>
      </view>
    </scroll-view>

    <!-- Decline modal -->
    <view v-if="showDeclineModal" class="modal-overlay" @tap.self="showDeclineModal = false">
      <view class="modal-card">
        <view class="modal-header">
          <text class="modal-title">婉拒面试</text>
          <text class="modal-close" @tap="showDeclineModal = false">✕</text>
        </view>
        <view class="modal-body">
          <text class="modal-hint">请告知婉拒原因，方便HR记录（将通过系统发送）</text>
          <view class="reason-chips">
            <view
              v-for="r in ['时间冲突', '已找到工作', '职位不匹配', '身体原因', '其他']"
              :key="r"
              class="reason-chip"
              :class="{ selected: declineReason === r }"
              @tap="declineReason = r"
            >
              {{ r }}
            </view>
          </view>
          <textarea
            v-model="declineReason"
            class="textarea-field"
            placeholder="或输入自定义原因..."
            placeholder-class="ph"
            maxlength="200"
          />
        </view>
        <view class="modal-footer">
          <button class="btn-cancel-modal" @tap="showDeclineModal = false">取消</button>
          <button class="btn-submit-modal danger" @tap="submitDecline">确认婉拒</button>
        </view>
      </view>
    </view>

    <!-- Negotiate modal -->
    <view v-if="showNegotiateModal" class="modal-overlay" @tap.self="showNegotiateModal = false">
      <view class="modal-card">
        <view class="modal-header">
          <text class="modal-title">协商面试时间</text>
          <text class="modal-close" @tap="showNegotiateModal = false">✕</text>
        </view>
        <view class="modal-body">
          <text class="modal-hint">请选择您方便的面试时间</text>
          <view class="field-group">
            <text class="field-label">期望日期</text>
            <picker mode="date" :value="negotiateDate" @change="onNegotiateDateChange">
              <view class="picker-wrap">
                <text :class="negotiateDate ? 'picker-val' : 'ph'">{{ negotiateDate || '请选择日期' }}</text>
                <text class="picker-arrow">›</text>
              </view>
            </picker>
          </view>
          <view class="field-group">
            <text class="field-label">期望时间（选填）</text>
            <view class="input-wrap">
              <input v-model="negotiateTime" class="field-input" placeholder="如：14:00" placeholder-class="ph" />
            </view>
          </view>
          <view class="field-group">
            <text class="field-label">备注（选填）</text>
            <textarea
              v-model="negotiateNote"
              class="textarea-field short"
              placeholder="补充说明..."
              placeholder-class="ph"
              maxlength="200"
            />
          </view>
        </view>
        <view class="modal-footer">
          <button class="btn-cancel-modal" @tap="showNegotiateModal = false">取消</button>
          <button class="btn-submit-modal" @tap="submitNegotiate">发送协商</button>
        </view>
      </view>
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

.list-view { flex: 1; padding: 16rpx; }

.loading-state, .empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 120rpx 40rpx;
  text { font-size: 28rpx; color: #bbb; }
}

.empty-icon { font-size: 80rpx; margin-bottom: 20rpx; }
.empty-title { font-size: 30rpx; color: #999; margin-bottom: 8rpx; }
.empty-sub { font-size: 24rpx; color: #ccc; }

.interview-card {
  background: #fff;
  border-radius: 20rpx;
  padding: 28rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.06);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 16rpx;
}

.company-name { font-size: 30rpx; font-weight: 700; color: #1a1a1a; display: block; margin-bottom: 6rpx; }
.job-title { font-size: 24rpx; color: #666; display: block; }

.status-badge {
  padding: 6rpx 20rpx;
  border-radius: 20rpx;
  font-size: 22rpx;
  font-weight: 500;
  white-space: nowrap;

  &.tag-warning { background: #FFF9E6; color: #F9A825; }
  &.tag-primary { background: #EFF3FF; color: #4B7BEC; }
  &.tag-success { background: #E8F8F0; color: #20BF6B; }
  &.tag-danger { background: #FFF0F1; color: #FC5C65; }
  &.tag-gray { background: #F5F5F5; color: #999; }
}

.divider { height: 1rpx; background: #F0F0F0; margin: 16rpx 0; }

.detail-grid {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
  margin-bottom: 16rpx;
}

.detail-item {
  display: flex;
  align-items: flex-start;
  gap: 16rpx;
}

.detail-icon { font-size: 32rpx; margin-top: 2rpx; }
.detail-label { font-size: 22rpx; color: #999; display: block; margin-bottom: 4rpx; }
.detail-value {
  font-size: 28rpx;
  color: #1a1a1a;
  display: block;
  &.link { color: #4B7BEC; }
}

.a11y-notice {
  display: flex;
  align-items: flex-start;
  gap: 12rpx;
  background: #EFF3FF;
  border-radius: 12rpx;
  padding: 16rpx 20rpx;
  margin-bottom: 16rpx;
}

.a11y-icon { font-size: 28rpx; margin-top: 2rpx; }
.a11y-label { font-size: 22rpx; color: #4B7BEC; display: block; margin-bottom: 4rpx; font-weight: 600; }
.a11y-content { font-size: 26rpx; color: #4B7BEC; display: block; }

.hr-note {
  background: #FFF9E6;
  border-radius: 12rpx;
  padding: 16rpx 20rpx;
  margin-bottom: 16rpx;
}

.hr-note-label { font-size: 22rpx; color: #F9A825; font-weight: 600; }
.hr-note-content { font-size: 26rpx; color: #666; }

.action-row {
  display: flex;
  gap: 12rpx;
  margin-top: 8rpx;
}

.btn-confirm {
  flex: 2;
  height: 80rpx;
  background: #4B7BEC;
  color: #fff;
  border-radius: 12rpx;
  font-size: 26rpx;
  font-weight: 600;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
}

.btn-negotiate {
  flex: 2;
  height: 80rpx;
  background: #fff;
  color: #FD9644;
  border: 2rpx solid #FD9644;
  border-radius: 12rpx;
  font-size: 24rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}

.btn-decline {
  flex: 1;
  height: 80rpx;
  background: #fff;
  color: #FC5C65;
  border: 2rpx solid #FC5C65;
  border-radius: 12rpx;
  font-size: 24rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}

.share-row { margin-top: 8rpx; }

.btn-share {
  width: 100%;
  height: 80rpx;
  background: #E8F8F0;
  color: #20BF6B;
  border-radius: 12rpx;
  font-size: 26rpx;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
}

// Modals
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.5);
  z-index: 100;
  display: flex;
  align-items: flex-end;
}

.modal-card {
  width: 100%;
  background: #fff;
  border-radius: 24rpx 24rpx 0 0;
  max-height: 80vh;
  display: flex;
  flex-direction: column;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 24rpx 32rpx;
  border-bottom: 1rpx solid #eee;
}

.modal-title { font-size: 32rpx; font-weight: 600; }
.modal-close {
  font-size: 28rpx;
  color: #999;
  min-height: 88rpx;
  min-width: 88rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}

.modal-body { padding: 24rpx 32rpx; overflow-y: auto; }
.modal-hint { font-size: 24rpx; color: #999; display: block; margin-bottom: 20rpx; }

.reason-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
  margin-bottom: 20rpx;
}

.reason-chip {
  height: 64rpx;
  padding: 0 24rpx;
  border: 2rpx solid #E5E5E5;
  border-radius: 32rpx;
  display: flex;
  align-items: center;
  font-size: 26rpx;
  color: #666;
  &.selected { border-color: #FC5C65; background: #FFF0F1; color: #FC5C65; }
}

.textarea-field {
  width: 100%;
  min-height: 160rpx;
  background: #F5F6FA;
  border: 2rpx solid #E5E5E5;
  border-radius: 12rpx;
  padding: 20rpx 24rpx;
  font-size: 28rpx;
  color: #1a1a1a;
  box-sizing: border-box;
  &.short { min-height: 100rpx; }
}

.ph { color: #bbb; }

.field-group { margin-bottom: 24rpx; }

.field-label {
  font-size: 26rpx;
  font-weight: 600;
  color: #333;
  display: block;
  margin-bottom: 12rpx;
}

.input-wrap {
  border: 2rpx solid #E5E5E5;
  border-radius: 12rpx;
  background: #fff;
}

.field-input {
  height: 88rpx;
  padding: 0 24rpx;
  font-size: 28rpx;
  color: #1a1a1a;
  width: 100%;
}

.picker-wrap {
  height: 88rpx;
  background: #fff;
  border: 2rpx solid #E5E5E5;
  border-radius: 12rpx;
  padding: 0 24rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.picker-val { font-size: 28rpx; color: #1a1a1a; }
.picker-arrow { font-size: 32rpx; color: #ccc; transform: rotate(90deg); display: block; }

.modal-footer {
  display: flex;
  gap: 16rpx;
  padding: 24rpx 32rpx;
  border-top: 1rpx solid #eee;
}

.btn-cancel-modal {
  flex: 1;
  height: 88rpx;
  background: #F5F6FA;
  color: #666;
  border-radius: 12rpx;
  font-size: 28rpx;
  border: 2rpx solid #E5E5E5;
  display: flex;
  align-items: center;
  justify-content: center;
}

.btn-submit-modal {
  flex: 2;
  height: 88rpx;
  background: #4B7BEC;
  color: #fff;
  border-radius: 12rpx;
  font-size: 28rpx;
  font-weight: 600;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  &.danger { background: #FC5C65; }
}
</style>
