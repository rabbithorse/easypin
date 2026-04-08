<script setup lang="ts">
import { ref } from 'vue'
import { profileApi } from '../../api/profile'
import { useAuthStore } from '../../stores/auth'

const authStore = useAuthStore()

const specialSkillOptions = ['手语', '盲文', '屏幕阅读器', '手语翻译']
const selectedSkills = ref<string[]>([])

interface Certificate {
  id: number
  name: string
  issuer: string
  date: string
}

const certificates = ref<Certificate[]>([])
const showCertForm = ref(false)
const certForm = ref({ id: 0, name: '', issuer: '', date: '' })
const certErrors = ref<Record<string, string>>({})

const selfDescription = ref('')
const maxDescLength = 200
const loading = ref(false)

function toggleSkill(skill: string) {
  const idx = selectedSkills.value.indexOf(skill)
  if (idx === -1) selectedSkills.value.push(skill)
  else selectedSkills.value.splice(idx, 1)
}

function openCertForm() {
  certForm.value = { id: Date.now(), name: '', issuer: '', date: '' }
  certErrors.value = {}
  showCertForm.value = true
}

function onCertDateChange(e: any) {
  certForm.value.date = e.detail.value
}

function saveCert() {
  const e: Record<string, string> = {}
  if (!certForm.value.name.trim()) e.name = '请输入证书名称'
  if (!certForm.value.issuer.trim()) e.issuer = '请输入颁发机构'
  certErrors.value = e
  if (Object.keys(e).length > 0) return
  certificates.value.push({ ...certForm.value })
  showCertForm.value = false
}

function deleteCert(id: number) {
  certificates.value = certificates.value.filter(c => c.id !== id)
}

async function handleSubmit() {
  if (loading.value) return

  const token = uni.getStorageSync('token')
  if (!token) {
    uni.showToast({ title: '登录已过期，请重新注册', icon: 'none' })
    setTimeout(function() {
      uni.reLaunch({ url: '/pages/register/basic-info' })
    }, 1500)
    return
  }

  const basicData = JSON.parse(uni.getStorageSync('reg_basic') || '{}')
  const resumeData = JSON.parse(uni.getStorageSync('reg_resume') || '{}')

  const payload = {
    ...basicData,
    ...resumeData,
    special_skills: selectedSkills.value,
    certificates: certificates.value,
    self_description: selfDescription.value,
  }

  loading.value = true
  try {
    await profileApi.submitRegistration(payload)
    authStore.updateUser({ status: 'PENDING' })
    uni.removeStorageSync('reg_basic')
    uni.removeStorageSync('reg_resume')
    uni.navigateTo({ url: '/pages/register/pending' })
  } catch (e: any) {
    uni.showToast({ title: e?.message || '提交失败，请重试', icon: 'none' })
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <view class="page">
    <!-- Step indicator -->
    <view class="step-bar">
      <view v-for="n in 4" :key="n" class="step-item">
        <view class="step-circle" :class="{ active: n === 3, done: n < 3 }">
          <text>{{ n }}</text>
        </view>
        <text class="step-label" :class="{ active: n === 3 }">
          {{ ['基本信息','完善简历','补充信息','等待审核'][n-1] }}
        </text>
        <view v-if="n < 4" class="step-line" :class="{ done: n < 3 }" />
      </view>
    </view>

    <scroll-view scroll-y class="form-scroll">
      <view class="form-body">

        <!-- Special skills -->
        <view class="section-card">
          <text class="section-title">特殊技能</text>
          <text class="section-hint">选择您掌握的特殊技能（可多选）</text>
          <view class="skill-grid">
            <view
              v-for="skill in specialSkillOptions"
              :key="skill"
              class="skill-chip"
              :class="{ selected: selectedSkills.includes(skill) }"
              @tap="toggleSkill(skill)"
            >
              <text>{{ skill }}</text>
            </view>
          </view>
        </view>

        <!-- Certificates -->
        <view class="section-card">
          <view class="section-header">
            <text class="section-title">证书奖项</text>
            <text class="add-btn" @tap="openCertForm">+ 添加</text>
          </view>
          <view v-if="certificates.length === 0" class="empty-hint-row">
            <text>暂无证书，添加证书可提升竞争力</text>
          </view>
          <view v-for="cert in certificates" :key="cert.id" class="cert-item">
            <view class="cert-info">
              <text class="cert-name">{{ cert.name }}</text>
              <text class="cert-meta">{{ cert.issuer }}{{ cert.date ? ' · ' + cert.date : '' }}</text>
            </view>
            <text class="cert-del" @tap="deleteCert(cert.id)">删除</text>
          </view>
        </view>

        <!-- Self description -->
        <view class="section-card">
          <text class="section-title">个人简介</text>
          <text class="section-hint">介绍自己的优势和求职意向（{{ selfDescription.length }}/{{ maxDescLength }}字）</text>
          <textarea
            v-model="selfDescription"
            class="textarea-field"
            placeholder="在这里写下您的个人简介，让HR更了解您..."
            placeholder-class="ph"
            :maxlength="maxDescLength"
            auto-height
          />
        </view>

      </view>
    </scroll-view>

    <!-- Certificate form modal -->
    <view v-if="showCertForm" class="modal-overlay" @tap.self="showCertForm = false">
      <view class="modal-card">
        <view class="modal-header">
          <text class="modal-title">添加证书</text>
          <text class="modal-close" @tap="showCertForm = false">✕</text>
        </view>
        <view class="modal-body">
          <view class="field-group">
            <text class="field-label required">证书名称</text>
            <view class="input-wrap" :class="{ error: certErrors.name }">
              <input v-model="certForm.name" class="field-input" placeholder="如：普通话水平测试证书" placeholder-class="ph" />
            </view>
            <text v-if="certErrors.name" class="err-txt">{{ certErrors.name }}</text>
          </view>
          <view class="field-group">
            <text class="field-label required">颁发机构</text>
            <view class="input-wrap" :class="{ error: certErrors.issuer }">
              <input v-model="certForm.issuer" class="field-input" placeholder="如：国家语言文字工作委员会" placeholder-class="ph" />
            </view>
            <text v-if="certErrors.issuer" class="err-txt">{{ certErrors.issuer }}</text>
          </view>
          <view class="field-group">
            <text class="field-label">获得时间</text>
            <picker mode="date" :value="certForm.date" @change="onCertDateChange">
              <view class="picker-wrap">
                <text :class="certForm.date ? 'picker-val' : 'ph'">{{ certForm.date || '请选择时间（选填）' }}</text>
                <text class="picker-arrow">›</text>
              </view>
            </picker>
          </view>
        </view>
        <view class="modal-footer">
          <button class="btn-save" @tap="saveCert">保存</button>
        </view>
      </view>
    </view>

    <!-- Bottom button -->
    <view class="bottom-bar">
      <button class="btn-submit" :disabled="loading" @tap="handleSubmit">
        {{ loading ? '提交中...' : '提交注册' }}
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

.step-bar {
  display: flex;
  justify-content: space-around;
  align-items: flex-start;
  background: #fff;
  padding: 24rpx 16rpx 16rpx;
}

.step-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex: 1;
  position: relative;
}

.step-circle {
  width: 56rpx;
  height: 56rpx;
  border-radius: 50%;
  background: #E5E5E5;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 8rpx;
  text { font-size: 24rpx; color: #999; font-weight: 600; }
  &.active { background: #4B7BEC; text { color: #fff; } }
  &.done { background: #20BF6B; text { color: #fff; } }
}

.step-label {
  font-size: 20rpx;
  color: #999;
  &.active { color: #4B7BEC; font-weight: 600; }
}

.step-line {
  position: absolute;
  top: 28rpx;
  right: -50%;
  width: 100%;
  height: 2rpx;
  background: #E5E5E5;
  &.done { background: #20BF6B; }
}

.form-scroll { flex: 1; }
.form-body { padding: 24rpx; }

.section-card {
  background: #fff;
  border-radius: 16rpx;
  padding: 24rpx;
  margin-bottom: 20rpx;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12rpx;
}

.section-title {
  font-size: 30rpx;
  font-weight: 600;
  color: #1a1a1a;
  display: block;
  margin-bottom: 8rpx;
}

.section-hint {
  font-size: 22rpx;
  color: #999;
  display: block;
  margin-bottom: 16rpx;
}

.add-btn {
  font-size: 28rpx;
  color: #4B7BEC;
  padding: 8rpx;
  min-height: 88rpx;
  display: flex;
  align-items: center;
}

.skill-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}

.skill-chip {
  height: 72rpx;
  padding: 0 28rpx;
  border: 2rpx solid #E5E5E5;
  border-radius: 36rpx;
  display: flex;
  align-items: center;
  font-size: 26rpx;
  color: #666;

  &.selected {
    border-color: #4B7BEC;
    background: #EFF3FF;
    color: #4B7BEC;
    font-weight: 500;
  }
}

.empty-hint-row {
  padding: 24rpx 0;
  text { font-size: 24rpx; color: #bbb; }
}

.cert-item {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 16rpx 0;
  border-bottom: 1rpx solid #f0f0f0;

  &:last-child { border-bottom: none; }
}

.cert-info { flex: 1; }
.cert-name { font-size: 28rpx; color: #1a1a1a; display: block; margin-bottom: 6rpx; }
.cert-meta { font-size: 22rpx; color: #999; display: block; }
.cert-del {
  font-size: 24rpx;
  color: #FC5C65;
  padding: 8rpx 16rpx;
  min-height: 88rpx;
  display: flex;
  align-items: center;
}

.textarea-field {
  width: 100%;
  min-height: 200rpx;
  background: #F5F6FA;
  border: 2rpx solid #E5E5E5;
  border-radius: 12rpx;
  padding: 20rpx 24rpx;
  font-size: 28rpx;
  color: #1a1a1a;
  box-sizing: border-box;
  line-height: 1.6;
}

.ph { color: #bbb; }

.field-group { margin-bottom: 24rpx; }

.field-label {
  font-size: 28rpx;
  font-weight: 600;
  color: #333;
  display: block;
  margin-bottom: 12rpx;
  &.required::after { content: ' *'; color: #FC5C65; }
}

.input-wrap {
  background: #fff;
  border: 2rpx solid #E5E5E5;
  border-radius: 12rpx;
  &.error { border-color: #FC5C65; }
}

.field-input {
  height: 88rpx;
  padding: 0 24rpx;
  font-size: 28rpx;
  color: #1a1a1a;
  width: 100%;
}

.err-txt { font-size: 22rpx; color: #FC5C65; display: block; margin-top: 8rpx; }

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

.modal-body { padding: 24rpx; overflow-y: auto; }
.modal-footer {
  padding: 24rpx 32rpx;
  border-top: 1rpx solid #eee;
}

.btn-save {
  width: 100%;
  height: 96rpx;
  background: #4B7BEC;
  color: #fff;
  border-radius: 16rpx;
  font-size: 32rpx;
  font-weight: 600;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
}

.bottom-bar {
  padding: 24rpx 32rpx;
  background: #fff;
  box-shadow: 0 -2rpx 12rpx rgba(0,0,0,0.06);
}

.btn-submit {
  width: 100%;
  height: 96rpx;
  background: #4B7BEC;
  color: #fff;
  border-radius: 16rpx;
  font-size: 32rpx;
  font-weight: 600;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  &[disabled] { opacity: 0.6; }
}
</style>
