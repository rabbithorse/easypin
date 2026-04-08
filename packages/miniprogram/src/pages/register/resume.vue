<template>
  <view class="page-container">
    <!-- 进度指示器 -->
    <view class="step-header">
      <text class="step-header__title">第2步：上传简历</text>
      <text class="step-header__sub">请上传或填写您的工作经历</text>
    </view>

    <!-- 模式切换 -->
    <view class="mode-tabs">
      <view
        class="mode-tab"
        :class="{ active: uploadMode === 'file' }"
        @tap="uploadMode = 'file'"
      >
        <text>上传简历文件</text>
      </view>
      <view
        class="mode-tab"
        :class="{ active: uploadMode === 'manual' }"
        @tap="uploadMode = 'manual'"
      >
        <text>手动填写</text>
      </view>
    </view>

    <scroll-view scroll-y class="form-scroll">
      <!-- 文件上传模式 -->
      <view v-if="uploadMode === 'file'" class="card">
        <view class="upload-resume-area" @tap="chooseResumeFile">
          <view v-if="!resumeFile" class="upload-resume-placeholder">
            <text class="upload-resume-icon">📄</text>
            <text class="upload-resume-text">点击上传简历</text>
            <text class="upload-resume-hint">支持 PDF、Word 格式，大小不超过 10MB</text>
          </view>
          <view v-else class="upload-resume-done">
            <text class="upload-resume-icon">✅</text>
            <text class="upload-resume-filename">{{ resumeFileName }}</text>
            <text class="upload-resume-change">重新上传</text>
          </view>
        </view>

        <view class="divider" />

        <text class="section-tip">上传后也可补充填写工作领域，方便系统推荐职位</text>
      </view>

      <!-- 工作领域（两种模式都显示） -->
      <view class="card">
        <text class="section-title">期望工作领域</text>
        <text class="section-hint">请选择您擅长或感兴趣的领域（可多选）</text>
        <view class="tag-grid">
          <view
            v-for="field in jobFieldOptions"
            :key="field"
            class="tag-item"
            :class="{ selected: selectedFields.includes(field) }"
            @tap="toggleField(field)"
          >
            <text>{{ field }}</text>
          </view>
        </view>
      </view>

      <!-- 手动填写模式 -->
      <view v-if="uploadMode === 'manual'" class="card">
        <view class="section-header">
          <text class="section-title">工作经历</text>
          <view class="add-btn" @tap="addExperience">
            <text class="add-btn__icon">+</text>
            <text class="add-btn__text">添加</text>
          </view>
        </view>

        <view
          v-for="(exp, idx) in workExperiences"
          :key="idx"
          class="exp-card"
        >
          <view class="exp-card__header">
            <text class="exp-card__num">工作经历 {{ idx + 1 }}</text>
            <text class="exp-card__del" @tap="removeExperience(idx)">删除</text>
          </view>

          <view class="form-row">
            <text class="form-row__label">公司名称</text>
            <input
              class="form-row__input"
              placeholder="请输入公司名称"
              placeholder-class="placeholder"
              v-model="exp.company"
            />
          </view>

          <view class="form-row">
            <text class="form-row__label">职位名称</text>
            <input
              class="form-row__input"
              placeholder="请输入职位名称"
              placeholder-class="placeholder"
              v-model="exp.position"
            />
          </view>

          <view class="form-row">
            <text class="form-row__label">入职时间</text>
            <picker mode="date" :value="exp.startDate" @change="(e) => exp.startDate = e.detail.value">
              <view class="form-row__select">
                <text :class="exp.startDate ? 'value-text' : 'placeholder'">
                  {{ exp.startDate || '请选择' }}
                </text>
                <text class="arrow">›</text>
              </view>
            </picker>
          </view>

          <view class="form-row">
            <text class="form-row__label">离职时间</text>
            <picker mode="date" :value="exp.endDate" @change="(e) => exp.endDate = e.detail.value">
              <view class="form-row__select">
                <text :class="exp.endDate ? 'value-text' : 'placeholder'">
                  {{ exp.endDate || '至今（留空）' }}
                </text>
                <text class="arrow">›</text>
              </view>
            </picker>
          </view>

          <view class="form-textarea-row">
            <text class="form-row__label">工作描述</text>
            <textarea
              class="form-textarea"
              placeholder="请描述主要工作内容和成就（选填）"
              placeholder-class="placeholder"
              v-model="exp.description"
              :maxlength="500"
              auto-height
            />
          </view>
        </view>

        <view v-if="workExperiences.length === 0" class="empty-exp">
          <text class="empty-exp__text">暂无工作经历，可直接跳过</text>
        </view>
      </view>

      <view class="bottom-actions">
        <button class="btn-outline" @tap="handleSkip">暂时跳过</button>
        <button class="btn-primary" @tap="handleNext" :loading="isSubmitting">
          下一步：补充资料
        </button>
      </view>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { ref, reactive } from "vue";
import { registerResume, uploadFile } from "@/api/auth";
import type { WorkExperience } from "@/api/auth";

const uploadMode = ref<"file" | "manual">("file");
const resumeFile = ref("");
const resumeFileName = ref("");
const isSubmitting = ref(false);

const jobFieldOptions = [
  "行政/文员",
  "客服/销售",
  "IT/技术",
  "设计/创意",
  "财务/会计",
  "教育/培训",
  "医疗/护理",
  "餐饮/服务",
  "物流/仓储",
  "制造/生产",
  "翻译/语言",
  "其他",
];

const selectedFields = ref<string[]>([]);

const workExperiences = reactive<WorkExperience[]>([]);

function toggleField(field: string) {
  const idx = selectedFields.value.indexOf(field);
  if (idx > -1) {
    selectedFields.value.splice(idx, 1);
  } else {
    selectedFields.value.push(field);
  }
}

function addExperience() {
  workExperiences.push({
    company: "",
    position: "",
    startDate: "",
    endDate: "",
    description: "",
  });
}

function removeExperience(idx: number) {
  workExperiences.splice(idx, 1);
}

function chooseResumeFile() {
  // 小程序中可使用 chooseMessageFile 选择文件
  uni.chooseMessageFile?.({
    count: 1,
    type: "file",
    extension: ["pdf", "doc", "docx"],
    success: async (res) => {
      const file = res.tempFiles[0];
      resumeFileName.value = file.name;
      try {
        const url = await uploadFile(file.path, "resume");
        resumeFile.value = url;
      } catch {
        resumeFile.value = file.path;
      }
    },
  });
}

async function handleNext() {
  if (uploadMode.value === "file" && !resumeFile.value) {
    if (selectedFields.value.length === 0) {
      uni.showToast({ title: "请上传简历或填写工作领域", icon: "none" });
      return;
    }
  }

  isSubmitting.value = true;
  try {
    await registerResume({
      uploadMode: uploadMode.value,
      resumeFileUrl: resumeFile.value || undefined,
      jobFields: selectedFields.value,
      workExperiences: uploadMode.value === "manual" ? workExperiences : undefined,
    });
    uni.navigateTo({ url: "/pages/register/extra-info" });
  } finally {
    isSubmitting.value = false;
  }
}

function handleSkip() {
  uni.navigateTo({ url: "/pages/register/extra-info" });
}
</script>

<style lang="scss" scoped>
.page-container {
  background: #f5f5f5;
  min-height: 100vh;
}

.step-header {
  background: #1677ff;
  padding: 32rpx 40rpx 40rpx;

  &__title {
    display: block;
    font-size: 36rpx;
    font-weight: 700;
    color: #ffffff;
    margin-bottom: 8rpx;
  }

  &__sub {
    font-size: 26rpx;
    color: rgba(255, 255, 255, 0.8);
  }
}

.mode-tabs {
  display: flex;
  background: #ffffff;
  border-bottom: 1rpx solid #f0f0f0;
}

.mode-tab {
  flex: 1;
  height: 88rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28rpx;
  color: #666666;
  position: relative;

  &.active {
    color: #1677ff;
    font-weight: 600;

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
}

.form-scroll {
  height: calc(100vh - 280rpx);
}

.card {
  background: #fff;
  border-radius: 16rpx;
  margin: 24rpx;
  padding: 32rpx;
}

.section-title {
  font-size: 30rpx;
  font-weight: 700;
  color: #1a1a1a;
  display: block;
  margin-bottom: 8rpx;
}

.section-hint {
  font-size: 24rpx;
  color: #999;
  display: block;
  margin-bottom: 24rpx;
}

.section-tip {
  font-size: 24rpx;
  color: #999;
  display: block;
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24rpx;
}

.upload-resume-area {
  min-height: 240rpx;
  border: 2rpx dashed #d0d0d0;
  border-radius: 16rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 24rpx;
}

.upload-resume-placeholder,
.upload-resume-done {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12rpx;
  padding: 40rpx;
}

.upload-resume-icon {
  font-size: 64rpx;
}

.upload-resume-text {
  font-size: 30rpx;
  color: #333;
  font-weight: 600;
}

.upload-resume-hint,
.upload-resume-change {
  font-size: 22rpx;
  color: #999;
}

.upload-resume-filename {
  font-size: 26rpx;
  color: #333;
}

.tag-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
  margin-top: 8rpx;
}

.tag-item {
  padding: 12rpx 28rpx;
  border-radius: 32rpx;
  border: 2rpx solid #e0e0e0;
  font-size: 26rpx;
  color: #666;

  &.selected {
    border-color: #1677ff;
    background: #e6f0ff;
    color: #1677ff;
  }
}

.exp-card {
  background: #f8f9fa;
  border-radius: 12rpx;
  padding: 24rpx;
  margin-bottom: 20rpx;

  &__header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20rpx;
  }

  &__num {
    font-size: 26rpx;
    font-weight: 600;
    color: #1677ff;
  }

  &__del {
    font-size: 24rpx;
    color: #ff4d4f;
  }
}

.add-btn {
  display: flex;
  align-items: center;
  gap: 8rpx;

  &__icon {
    font-size: 32rpx;
    color: #1677ff;
  }

  &__text {
    font-size: 26rpx;
    color: #1677ff;
  }
}

.form-row {
  display: flex;
  align-items: center;
  min-height: 80rpx;
  border-bottom: 1rpx solid #eeeeee;
  padding: 12rpx 0;

  &:last-child {
    border-bottom: none;
  }

  &__label {
    font-size: 26rpx;
    color: #666;
    width: 140rpx;
    flex-shrink: 0;
  }

  &__input {
    flex: 1;
    font-size: 26rpx;
    color: #333;
    height: 56rpx;
  }

  &__select {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
}

.form-textarea-row {
  display: flex;
  flex-direction: column;
  padding: 16rpx 0;
}

.form-textarea {
  width: 100%;
  min-height: 160rpx;
  font-size: 26rpx;
  color: #333;
  margin-top: 12rpx;
  line-height: 1.6;
}

.value-text {
  font-size: 26rpx;
  color: #333;
}

.placeholder {
  color: #ccc;
  font-size: 26rpx;
}

.arrow {
  font-size: 36rpx;
  color: #ccc;
}

.empty-exp {
  padding: 40rpx;
  text-align: center;

  &__text {
    font-size: 26rpx;
    color: #999;
  }
}

.bottom-actions {
  padding: 32rpx 24rpx 60rpx;
  display: flex;
  gap: 20rpx;
}

.btn-primary,
.btn-outline {
  flex: 1;
  height: 96rpx;
  line-height: 96rpx;
  border-radius: 48rpx;
  font-size: 30rpx;
  border: none;

  &::after {
    border: none;
  }
}

.btn-primary {
  background: #1677ff;
  color: #fff;
}

.btn-outline {
  background: transparent;
  color: #1677ff;
  border: 2rpx solid #1677ff;
}

.divider {
  height: 1rpx;
  background: #f0f0f0;
  margin: 16rpx 0;
}
</style>
