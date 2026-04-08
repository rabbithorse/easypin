<script setup lang="ts">
import { ref, reactive } from 'vue'

const activeTab = ref<'upload' | 'manual'>('upload')

// Upload tab state
const uploadedFile = ref<{ name: string; path: string } | null>(null)
const uploading = ref(false)
const uploadProgress = ref(0)

// Manual tab state
const workDomain = ref('')

interface Experience {
  id: number
  company: string
  position: string
  start_date: string
  end_date: string
  is_current: boolean
  description: string
}

const experiences = ref<Experience[]>([])
const showAddForm = ref(false)
const editingExp = reactive<Experience>({
  id: 0,
  company: '',
  position: '',
  start_date: '',
  end_date: '',
  is_current: false,
  description: '',
})
const expErrors = ref<Record<string, string>>({})

function chooseFile() {
  // WeChat mini program uses chooseMessageFile for non-image files
  uni.chooseMessageFile({
    count: 1,
    type: 'file',
    extension: ['pdf', 'doc', 'docx'],
    success: (res: any) => {
      const file = res.tempFiles[0]
      uploadedFile.value = { name: file.name, path: file.path }
      simulateUpload()
    },
    fail: () => {
      uni.showToast({ title: '选择文件失败', icon: 'none' })
    },
  })
}

function simulateUpload() {
  uploading.value = true
  uploadProgress.value = 0
  const timer = setInterval(() => {
    uploadProgress.value += 20
    if (uploadProgress.value >= 100) {
      clearInterval(timer)
      uploading.value = false
      uni.showToast({ title: '上传成功', icon: 'success' })
    }
  }, 300)
}

function openAddForm() {
  Object.assign(editingExp, {
    id: Date.now(),
    company: '',
    position: '',
    start_date: '',
    end_date: '',
    is_current: false,
    description: '',
  })
  expErrors.value = {}
  showAddForm.value = true
}

function validateExp(): boolean {
  const e: Record<string, string> = {}
  if (!editingExp.company.trim()) e.company = '请输入公司名称'
  if (!editingExp.position.trim()) e.position = '请输入职位名称'
  if (!editingExp.start_date) e.start_date = '请选择开始时间'
  expErrors.value = e
  return Object.keys(e).length === 0
}

function onStartDateChange(e: any) {
  editingExp.start_date = e.detail.value
  delete expErrors.value.start_date
}

function onEndDateChange(e: any) {
  editingExp.end_date = e.detail.value
}

function saveExperience() {
  if (!validateExp()) return
  const idx = experiences.value.findIndex(x => x.id === editingExp.id)
  if (idx !== -1) {
    experiences.value[idx] = { ...editingExp }
  } else {
    experiences.value.push({ ...editingExp })
  }
  showAddForm.value = false
}

function deleteExperience(id: number) {
  uni.showModal({
    title: '确认删除',
    content: '确定要删除这段工作经历吗？',
    success: (res) => {
      if (res.confirm) {
        experiences.value = experiences.value.filter(x => x.id !== id)
      }
    },
  })
}

function goNext() {
  if (activeTab.value === 'upload' && !uploadedFile.value) {
    uni.showModal({
      title: '提示',
      content: '您尚未上传简历，确定要跳过吗？',
      success: (res) => {
        if (res.confirm) {
          saveAndNavigate()
        }
      },
    })
    return
  }
  saveAndNavigate()
}

function saveAndNavigate() {
  uni.setStorageSync('reg_resume', JSON.stringify({
    type: activeTab.value,
    file: uploadedFile.value,
    work_domain: workDomain.value,
    experiences: experiences.value,
  }))
  uni.navigateTo({ url: '/pages/register/extra-info' })
}
</script>

<template>
  <view class="page">
    <!-- Step indicator -->
    <view class="step-bar">
      <view v-for="n in 4" :key="n" class="step-item">
        <view class="step-circle" :class="{ active: n === 2, done: n < 2 }">
          <text>{{ n }}</text>
        </view>
        <text class="step-label" :class="{ active: n === 2 }">
          {{ ['基本信息','完善简历','补充信息','等待审核'][n-1] }}
        </text>
        <view v-if="n < 4" class="step-line" :class="{ done: n < 2 }" />
      </view>
    </view>

    <!-- Tabs -->
    <view class="tab-row">
      <view
        class="tab-btn"
        :class="{ active: activeTab === 'upload' }"
        @tap="activeTab = 'upload'"
      >
        上传简历
      </view>
      <view
        class="tab-btn"
        :class="{ active: activeTab === 'manual' }"
        @tap="activeTab = 'manual'"
      >
        手动创建
      </view>
    </view>

    <scroll-view scroll-y class="form-scroll">
      <view class="form-body">

        <!-- Upload tab -->
        <view v-if="activeTab === 'upload'">
          <view class="upload-card" @tap="chooseFile">
            <view v-if="!uploadedFile" class="upload-placeholder">
              <text class="upload-icon">📄</text>
              <text class="upload-title">点击上传简历文件</text>
              <text class="upload-hint">支持 PDF、DOC、DOCX 格式，大小不超过 10MB</text>
            </view>
            <view v-else class="file-preview">
              <text class="file-icon">📄</text>
              <view class="file-info">
                <text class="file-name">{{ uploadedFile.name }}</text>
                <view v-if="uploading" class="progress-wrap">
                  <view class="progress-track">
                    <view class="progress-fill" :style="{ width: uploadProgress + '%' }" />
                  </view>
                  <text class="progress-text">{{ uploadProgress }}%</text>
                </view>
                <text v-else class="file-status">上传成功 ✓</text>
              </view>
            </view>
          </view>
          <view class="tip-card">
            <text class="tip-icon">💡</text>
            <text class="tip-text">简历将帮助HR快速了解您的经历，提升面试机会</text>
          </view>
        </view>

        <!-- Manual tab -->
        <view v-if="activeTab === 'manual'">
          <view class="field-group">
            <text class="field-label">求职方向</text>
            <view class="input-wrap">
              <input
                v-model="workDomain"
                class="field-input"
                placeholder="如：前端开发、客服、行政"
                placeholder-class="ph"
              />
            </view>
          </view>

          <view class="section-header">
            <text class="section-title">工作经历</text>
            <text class="add-btn" @tap="openAddForm">+ 添加</text>
          </view>

          <view v-if="experiences.length === 0" class="empty-exp">
            <text class="empty-text">暂无工作经历</text>
            <text class="empty-hint">添加工作经历可提升求职成功率</text>
          </view>

          <view v-for="exp in experiences" :key="exp.id" class="exp-card">
            <view class="exp-header">
              <view>
                <text class="exp-company">{{ exp.company }}</text>
                <text class="exp-position">{{ exp.position }}</text>
              </view>
              <text class="exp-delete" @tap="deleteExperience(exp.id)">删除</text>
            </view>
            <text class="exp-dates">
              {{ exp.start_date }} - {{ exp.is_current ? '至今' : exp.end_date }}
            </text>
            <text v-if="exp.description" class="exp-desc">{{ exp.description }}</text>
          </view>
        </view>

      </view>
    </scroll-view>

    <!-- Add experience modal -->
    <view v-if="showAddForm" class="modal-overlay" @tap.self="showAddForm = false">
      <view class="modal-card">
        <view class="modal-header">
          <text class="modal-title">添加工作经历</text>
          <text class="modal-close" @tap="showAddForm = false">✕</text>
        </view>
        <scroll-view scroll-y class="modal-body">
          <view class="field-group">
            <text class="field-label required">公司名称</text>
            <view class="input-wrap" :class="{ error: expErrors.company }">
              <input v-model="editingExp.company" class="field-input" placeholder="请输入公司名称" placeholder-class="ph" />
            </view>
            <text v-if="expErrors.company" class="err-txt">{{ expErrors.company }}</text>
          </view>
          <view class="field-group">
            <text class="field-label required">职位名称</text>
            <view class="input-wrap" :class="{ error: expErrors.position }">
              <input v-model="editingExp.position" class="field-input" placeholder="请输入职位名称" placeholder-class="ph" />
            </view>
            <text v-if="expErrors.position" class="err-txt">{{ expErrors.position }}</text>
          </view>
          <view class="field-group">
            <text class="field-label required">开始时间</text>
            <picker mode="date" :value="editingExp.start_date" @change="onStartDateChange">
              <view class="picker-wrap" :class="{ error: expErrors.start_date }">
                <text :class="editingExp.start_date ? 'picker-val' : 'ph'">
                  {{ editingExp.start_date || '请选择开始时间' }}
                </text>
                <text class="picker-arrow">›</text>
              </view>
            </picker>
            <text v-if="expErrors.start_date" class="err-txt">{{ expErrors.start_date }}</text>
          </view>
          <view class="field-group">
            <view class="current-row">
              <text class="field-label">至今在职</text>
              <switch :checked="editingExp.is_current" @change="editingExp.is_current = $event.detail.value" color="#4B7BEC" />
            </view>
          </view>
          <view v-if="!editingExp.is_current" class="field-group">
            <text class="field-label">结束时间</text>
            <picker mode="date" :value="editingExp.end_date" @change="onEndDateChange">
              <view class="picker-wrap">
                <text :class="editingExp.end_date ? 'picker-val' : 'ph'">
                  {{ editingExp.end_date || '请选择结束时间' }}
                </text>
                <text class="picker-arrow">›</text>
              </view>
            </picker>
          </view>
          <view class="field-group">
            <text class="field-label">工作描述</text>
            <textarea
              v-model="editingExp.description"
              class="textarea-field"
              placeholder="简要描述工作内容和成就（选填）"
              placeholder-class="ph"
              maxlength="500"
            />
          </view>
        </scroll-view>
        <view class="modal-footer">
          <button class="btn-save" @tap="saveExperience">保存</button>
        </view>
      </view>
    </view>

    <!-- Bottom button -->
    <view class="bottom-bar">
      <button class="btn-next" @tap="goNext">下一步</button>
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

.tab-row {
  display: flex;
  background: #fff;
  border-bottom: 2rpx solid #eee;
}

.tab-btn {
  flex: 1;
  height: 88rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28rpx;
  color: #999;
  &.active {
    color: #4B7BEC;
    font-weight: 600;
    border-bottom: 4rpx solid #4B7BEC;
  }
}

.form-scroll { flex: 1; }
.form-body { padding: 24rpx; }

.upload-card {
  background: #fff;
  border: 2rpx dashed #ccc;
  border-radius: 16rpx;
  padding: 40rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 240rpx;
  margin-bottom: 20rpx;
}

.upload-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.upload-icon { font-size: 64rpx; margin-bottom: 16rpx; }
.upload-title { font-size: 28rpx; color: #555; margin-bottom: 8rpx; }
.upload-hint { font-size: 22rpx; color: #aaa; text-align: center; }

.file-preview {
  display: flex;
  align-items: flex-start;
  gap: 20rpx;
  width: 100%;
}

.file-icon { font-size: 56rpx; }
.file-info { flex: 1; }
.file-name { font-size: 28rpx; color: #1a1a1a; display: block; margin-bottom: 12rpx; }

.progress-wrap {
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.progress-track {
  flex: 1;
  height: 8rpx;
  background: #eee;
  border-radius: 4rpx;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: #4B7BEC;
  border-radius: 4rpx;
  transition: width 0.3s;
}

.progress-text { font-size: 22rpx; color: #666; }
.file-status { font-size: 24rpx; color: #20BF6B; }

.tip-card {
  display: flex;
  align-items: center;
  gap: 12rpx;
  background: #EFF3FF;
  border-radius: 12rpx;
  padding: 20rpx 24rpx;
}

.tip-icon { font-size: 28rpx; }
.tip-text { font-size: 24rpx; color: #4B7BEC; flex: 1; }

.field-group { margin-bottom: 28rpx; }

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

.ph { color: #bbb; }
.err-txt { font-size: 22rpx; color: #FC5C65; display: block; margin-top: 8rpx; }

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16rpx;
}

.section-title { font-size: 30rpx; font-weight: 600; color: #1a1a1a; }

.add-btn {
  font-size: 28rpx;
  color: #4B7BEC;
  padding: 8rpx 16rpx;
  min-height: 88rpx;
  display: flex;
  align-items: center;
}

.empty-exp {
  background: #fff;
  border-radius: 16rpx;
  padding: 48rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.empty-text { font-size: 28rpx; color: #999; margin-bottom: 8rpx; }
.empty-hint { font-size: 22rpx; color: #ccc; }

.exp-card {
  background: #fff;
  border-radius: 16rpx;
  padding: 24rpx;
  margin-bottom: 16rpx;
}

.exp-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 8rpx;
}

.exp-company { font-size: 28rpx; font-weight: 600; color: #1a1a1a; display: block; }
.exp-position { font-size: 24rpx; color: #666; display: block; margin-top: 4rpx; }
.exp-delete { font-size: 24rpx; color: #FC5C65; padding: 8rpx; min-height: 88rpx; display: flex; align-items: center; }
.exp-dates { font-size: 22rpx; color: #999; display: block; margin-bottom: 8rpx; }
.exp-desc { font-size: 24rpx; color: #555; line-height: 1.6; display: block; }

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
  padding: 8rpx;
  min-height: 88rpx;
  min-width: 88rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}

.modal-body { flex: 1; padding: 24rpx; overflow-y: auto; }

.textarea-field {
  width: 100%;
  min-height: 160rpx;
  background: #fff;
  border: 2rpx solid #E5E5E5;
  border-radius: 12rpx;
  padding: 20rpx 24rpx;
  font-size: 28rpx;
  color: #1a1a1a;
  box-sizing: border-box;
}

.current-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #fff;
  border-radius: 12rpx;
  padding: 0 24rpx;
  height: 88rpx;
  border: 2rpx solid #E5E5E5;
  .field-label { margin: 0; }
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
  &.error { border-color: #FC5C65; }
}

.picker-val { font-size: 28rpx; color: #1a1a1a; }
.picker-arrow { font-size: 32rpx; color: #ccc; transform: rotate(90deg); display: block; }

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

.btn-next {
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
</style>
