<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useAuthStore } from '../../stores/auth'
import { useAccessibilityStore } from '../../stores/accessibility'
import { profileApi } from '../../api/profile'
import { request } from '../../api/http'

const authStore = useAuthStore()
const a11yStore = useAccessibilityStore()

// Privacy settings
const resumeVisible = ref(true)
const disabilityShareLevel = ref('HR_ONLY')

// Notification settings
const notifyInterview = ref(true)
const notifyApplication = ref(true)
const notifyJobMatch = ref(true)

// Password change
const showPwdModal = ref(false)
const pwdForm = ref({ old_password: '', new_password: '', confirm_password: '' })
const pwdErrors = ref<Record<string, string>>({})
const savingPwd = ref(false)

const fontSizeOptions = [
  { label: '标准', value: 'normal' },
  { label: '大字号', value: 'large' },
  { label: '超大字号', value: 'xlarge' },
]

const disabilityShareOptions = [
  { label: '仅HR可见', value: 'HR_ONLY' },
  { label: '公开', value: 'PUBLIC' },
  { label: '不显示', value: 'HIDDEN' },
]
const disabilityShareIndex = ref(0)

async function loadSettings() {
  try {
    const pref = await profileApi.getPreference()
    const p = (pref || {}) as any
    resumeVisible.value = p.resume_visible ?? true
    disabilityShareLevel.value = p.disability_share_level ?? 'HR_ONLY'
    disabilityShareIndex.value = disabilityShareOptions.findIndex(o => o.value === disabilityShareLevel.value)
    notifyInterview.value = p.notify_interview ?? true
    notifyApplication.value = p.notify_application ?? true
    notifyJobMatch.value = p.notify_job_match ?? true
  } catch (_e) { }
}

async function savePrivacySettings() {
  try {
    await profileApi.updatePreference({
      resume_visible: resumeVisible.value,
      disability_share_level: disabilityShareLevel.value,
    })
    uni.showToast({ title: '保存成功', icon: 'success' })
  } catch (_e) { }
}

async function saveNotificationSettings() {
  try {
    await profileApi.updatePreference({
      notify_interview: notifyInterview.value,
      notify_application: notifyApplication.value,
      notify_job_match: notifyJobMatch.value,
    })
    uni.showToast({ title: '保存成功', icon: 'success' })
  } catch (_e) { }
}

function onDisabilityShareChange(e: any) {
  disabilityShareIndex.value = e.detail.value
  disabilityShareLevel.value = disabilityShareOptions[disabilityShareIndex.value].value
  savePrivacySettings()
}

function setFontSize(size: string) {
  a11yStore.setFontSize(size as any)
}

function toggleHighContrast() {
  a11yStore.toggleHighContrast()
}

function toggleReduceMotion() {
  a11yStore.toggleReduceMotion()
}

function validatePwd(): boolean {
  const e: Record<string, string> = {}
  if (!pwdForm.value.old_password) e.old_password = '请输入当前密码'
  if (!pwdForm.value.new_password || pwdForm.value.new_password.length < 6)
    e.new_password = '新密码至少6位'
  if (pwdForm.value.new_password !== pwdForm.value.confirm_password)
    e.confirm_password = '两次密码不一致'
  pwdErrors.value = e
  return Object.keys(e).length === 0
}

async function submitPwdChange() {
  if (!validatePwd()) return
  savingPwd.value = true
  try {
    await request('/auth/change-password', {
      method: 'POST',
      data: {
        old_password: pwdForm.value.old_password,
        new_password: pwdForm.value.new_password,
      },
    })
    uni.showToast({ title: '密码修改成功', icon: 'success' })
    showPwdModal.value = false
    pwdForm.value = { old_password: '', new_password: '', confirm_password: '' }
  } catch (_e) { } finally {
    savingPwd.value = false
  }
}

function maskPhone(phone: string): string {
  if (!phone || phone.length < 11) return phone
  return phone.slice(0, 3) + '****' + phone.slice(-4)
}

function contactSupport() {
  uni.makePhoneCall({ phoneNumber: '400-000-0000' })
}

function goAbout() {
  uni.showModal({
    title: 'EasyPin v1.0.0',
    content: '残疾人求职平台\n帮助残疾人找到合适工作\n\n© 2025 EasyPin Team',
    showCancel: false,
    confirmText: '知道了',
  })
}

function handleLogout() {
  uni.showModal({
    title: '确认退出',
    content: '确定要退出登录吗？',
    confirmText: '退出',
    confirmColor: '#FC5C65',
    success: (res) => {
      if (res.confirm) {
        authStore.logout()
      }
    },
  })
}

onMounted(() => {
  a11yStore.init()
  loadSettings()
})
</script>

<template>
  <view class="page" :style="a11yStore.rootStyle">
    <scroll-view scroll-y class="scroll-view">

      <!-- Account section -->
      <view class="section-title-row">账号设置</view>
      <view class="menu-section">
        <view class="menu-item">
          <text class="menu-label">手机号</text>
          <text class="menu-value">{{ maskPhone(authStore.user?.phone || '') }}</text>
        </view>
        <view class="menu-item" @tap="showPwdModal = true">
          <text class="menu-label">修改密码</text>
          <text class="menu-arrow">›</text>
        </view>
      </view>

      <!-- Privacy section -->
      <view class="section-title-row">隐私设置</view>
      <view class="menu-section">
        <view class="menu-item">
          <view>
            <text class="menu-label">简历可见性</text>
            <text class="menu-sub">关闭后HR无法主动查看您的简历</text>
          </view>
          <switch
            :checked="resumeVisible"
            @change="resumeVisible = $event.detail.value; savePrivacySettings()"
            color="#4B7BEC"
          />
        </view>
        <view class="menu-item">
          <text class="menu-label">残障信息共享</text>
          <picker
            mode="selector"
            :range="disabilityShareOptions"
            range-key="label"
            :value="disabilityShareIndex"
            @change="onDisabilityShareChange"
          >
            <view class="picker-value">
              <text class="menu-value">{{ disabilityShareOptions[disabilityShareIndex].label }}</text>
              <text class="picker-arrow">›</text>
            </view>
          </picker>
        </view>
      </view>

      <!-- Accessibility section -->
      <view class="section-title-row">无障碍</view>
      <view class="menu-section">
        <view class="menu-item stack">
          <text class="menu-label">字体大小</text>
          <view class="font-size-row">
            <view
              v-for="opt in fontSizeOptions"
              :key="opt.value"
              class="font-chip"
              :class="{ active: a11yStore.fontSize === opt.value }"
              @tap="setFontSize(opt.value)"
            >
              <text :style="{ fontSize: opt.value === 'normal' ? '24rpx' : opt.value === 'large' ? '28rpx' : '32rpx' }">
                {{ opt.label }}
              </text>
            </view>
          </view>
        </view>
        <view class="menu-item">
          <view>
            <text class="menu-label">高对比度</text>
            <text class="menu-sub">增强文字和背景的对比度</text>
          </view>
          <switch
            :checked="a11yStore.highContrast"
            @change="toggleHighContrast"
            color="#4B7BEC"
          />
        </view>
        <view class="menu-item">
          <view>
            <text class="menu-label">减少动画</text>
            <text class="menu-sub">关闭页面切换和加载动画</text>
          </view>
          <switch
            :checked="a11yStore.reduceMotion"
            @change="toggleReduceMotion"
            color="#4B7BEC"
          />
        </view>
      </view>

      <!-- Notifications section -->
      <view class="section-title-row">通知设置</view>
      <view class="menu-section">
        <view class="menu-item">
          <text class="menu-label">面试通知</text>
          <switch
            :checked="notifyInterview"
            @change="notifyInterview = $event.detail.value; saveNotificationSettings()"
            color="#4B7BEC"
          />
        </view>
        <view class="menu-item">
          <text class="menu-label">投递状态更新</text>
          <switch
            :checked="notifyApplication"
            @change="notifyApplication = $event.detail.value; saveNotificationSettings()"
            color="#4B7BEC"
          />
        </view>
        <view class="menu-item">
          <text class="menu-label">新职位推荐</text>
          <switch
            :checked="notifyJobMatch"
            @change="notifyJobMatch = $event.detail.value; saveNotificationSettings()"
            color="#4B7BEC"
          />
        </view>
      </view>

      <!-- About section -->
      <view class="section-title-row">关于</view>
      <view class="menu-section">
        <view class="menu-item" @tap="contactSupport">
          <text class="menu-label">联系客服</text>
          <text class="menu-value">400-000-0000</text>
          <text class="menu-arrow">›</text>
        </view>
        <view class="menu-item" @tap="goAbout">
          <text class="menu-label">关于EasyPin</text>
          <text class="menu-value">v1.0.0</text>
          <text class="menu-arrow">›</text>
        </view>
      </view>

      <!-- Logout -->
      <view class="logout-section">
        <button class="btn-logout" @tap="handleLogout">退出登录</button>
      </view>

      <view class="bottom-spacer" />
    </scroll-view>

    <!-- Password change modal -->
    <view v-if="showPwdModal" class="modal-overlay" @tap.self="showPwdModal = false">
      <view class="modal-card">
        <view class="modal-header">
          <text class="modal-title">修改密码</text>
          <text class="modal-close" @tap="showPwdModal = false">✕</text>
        </view>
        <view class="modal-body">
          <view class="field-group">
            <text class="field-label">当前密码</text>
            <view class="input-wrap" :class="{ error: pwdErrors.old_password }">
              <input
                v-model="pwdForm.old_password"
                class="field-input"
                password
                placeholder="请输入当前密码"
                placeholder-class="ph"
                @input="delete pwdErrors.old_password"
              />
            </view>
            <text v-if="pwdErrors.old_password" class="err-txt">{{ pwdErrors.old_password }}</text>
          </view>
          <view class="field-group">
            <text class="field-label">新密码</text>
            <view class="input-wrap" :class="{ error: pwdErrors.new_password }">
              <input
                v-model="pwdForm.new_password"
                class="field-input"
                password
                placeholder="至少6位新密码"
                placeholder-class="ph"
                @input="delete pwdErrors.new_password"
              />
            </view>
            <text v-if="pwdErrors.new_password" class="err-txt">{{ pwdErrors.new_password }}</text>
          </view>
          <view class="field-group">
            <text class="field-label">确认新密码</text>
            <view class="input-wrap" :class="{ error: pwdErrors.confirm_password }">
              <input
                v-model="pwdForm.confirm_password"
                class="field-input"
                password
                placeholder="再次输入新密码"
                placeholder-class="ph"
                @input="delete pwdErrors.confirm_password"
              />
            </view>
            <text v-if="pwdErrors.confirm_password" class="err-txt">{{ pwdErrors.confirm_password }}</text>
          </view>
        </view>
        <view class="modal-footer">
          <button class="btn-cancel-modal" @tap="showPwdModal = false">取消</button>
          <button class="btn-save-modal" :disabled="savingPwd" @tap="submitPwdChange">
            {{ savingPwd ? '保存中...' : '确认修改' }}
          </button>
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

.scroll-view { flex: 1; }

.section-title-row {
  font-size: calc(24rpx * var(--font-scale));
  color: #999;
  padding: 24rpx 32rpx 12rpx;
  font-weight: 500;
  letter-spacing: 1rpx;
}

.menu-section {
  background: #fff;
  border-radius: 16rpx;
  margin: 0 16rpx 16rpx;
  overflow: hidden;
}

.menu-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 28rpx;
  min-height: 104rpx;
  border-bottom: 1rpx solid #F5F5F5;
  gap: 16rpx;

  &:last-child { border-bottom: none; }
  &:active { background: #F9F9F9; }

  &.stack {
    flex-direction: column;
    align-items: flex-start;
    padding: 20rpx 28rpx;
  }
}

.menu-label {
  font-size: calc(28rpx * var(--font-scale));
  color: #1a1a1a;
  font-weight: 500;
  display: block;
}

.menu-sub {
  font-size: calc(22rpx * var(--font-scale));
  color: #999;
  display: block;
  margin-top: 4rpx;
}

.menu-value {
  font-size: calc(26rpx * var(--font-scale));
  color: #999;
}

.menu-arrow {
  font-size: 36rpx;
  color: #ccc;
}

.picker-value {
  display: flex;
  align-items: center;
  gap: 4rpx;
}

.picker-arrow {
  font-size: 32rpx;
  color: #ccc;
}

.font-size-row {
  display: flex;
  gap: 12rpx;
  margin-top: 12rpx;
}

.font-chip {
  flex: 1;
  height: 72rpx;
  border: 2rpx solid #E5E5E5;
  border-radius: 12rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #666;

  &.active {
    border-color: #4B7BEC;
    background: #EFF3FF;
    color: #4B7BEC;
    font-weight: 600;
  }
}

.logout-section {
  padding: 8rpx 32rpx 16rpx;
}

.btn-logout {
  width: 100%;
  height: 88rpx;
  background: #fff;
  color: #FC5C65;
  border-radius: 16rpx;
  font-size: 28rpx;
  font-weight: 500;
  border: 2rpx solid #FC5C65;
  display: flex;
  align-items: center;
  justify-content: center;
}

.bottom-spacer { height: 40rpx; }

// Modal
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

.modal-body { padding: 24rpx 32rpx; }
.modal-footer {
  display: flex;
  gap: 16rpx;
  padding: 16rpx 32rpx 32rpx;
}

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
  overflow: hidden;
  &.error { border-color: #FC5C65; }
}

.field-input {
  height: 88rpx;
  padding: 0 24rpx;
  font-size: 28rpx;
  color: #1a1a1a;
  width: 100%;
}

.ph { color: #bbb; }
.err-txt { font-size: 22rpx; color: #FC5C65; display: block; margin-top: 8rpx; }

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

.btn-save-modal {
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
  &[disabled] { opacity: 0.6; }
}
</style>
