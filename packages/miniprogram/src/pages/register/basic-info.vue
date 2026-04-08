<template>
  <view class="page-container">
    <!-- 进度指示器 -->
    <view class="progress-bar">
      <view class="progress-bar__step" :class="{ active: true, done: true }">
        <text class="progress-bar__num">1</text>
      </view>
      <view class="progress-bar__line" />
      <view class="progress-bar__step">
        <text class="progress-bar__num">2</text>
      </view>
      <view class="progress-bar__line" />
      <view class="progress-bar__step">
        <text class="progress-bar__num">3</text>
      </view>
      <view class="progress-bar__line" />
      <view class="progress-bar__step">
        <text class="progress-bar__num">4</text>
      </view>
    </view>
    <view class="progress-labels">
      <text>基本信息</text>
      <text>简历</text>
      <text>补充资料</text>
      <text>等待审核</text>
    </view>

    <scroll-view scroll-y class="form-scroll">
      <view class="card">
        <text class="section-title">个人基本信息</text>

        <!-- 手机号 -->
        <view class="form-row">
          <text class="form-row__label required">手机号</text>
          <input
            class="form-row__input"
            type="number"
            maxlength="11"
            placeholder="请输入手机号"
            placeholder-class="placeholder"
            v-model="form.phone"
          />
        </view>

        <!-- 密码 -->
        <view class="form-row">
          <text class="form-row__label required">设置密码</text>
          <input
            class="form-row__input"
            type="password"
            placeholder="6-16位字母+数字"
            placeholder-class="placeholder"
            v-model="form.password"
          />
        </view>

        <!-- 真实姓名 -->
        <view class="form-row">
          <text class="form-row__label required">真实姓名</text>
          <input
            class="form-row__input"
            type="text"
            placeholder="请输入真实姓名"
            placeholder-class="placeholder"
            v-model="form.realName"
          />
        </view>

        <!-- 性别 -->
        <view class="form-row">
          <text class="form-row__label required">性别</text>
          <view class="radio-group">
            <view
              v-for="item in genderOptions"
              :key="item.value"
              class="radio-item"
              :class="{ selected: form.gender === item.value }"
              @tap="form.gender = item.value"
            >
              <text>{{ item.label }}</text>
            </view>
          </view>
        </view>

        <!-- 年龄 -->
        <view class="form-row">
          <text class="form-row__label required">年龄</text>
          <input
            class="form-row__input"
            type="number"
            maxlength="3"
            placeholder="请输入年龄"
            placeholder-class="placeholder"
            v-model="form.age"
          />
        </view>

        <!-- 学历 -->
        <view class="form-row" @tap="showEducationPicker = true">
          <text class="form-row__label required">学历</text>
          <view class="form-row__select">
            <text :class="form.education ? 'value-text' : 'placeholder'">
              {{ form.education || '请选择学历' }}
            </text>
            <text class="arrow">›</text>
          </view>
        </view>

        <!-- 毕业学校 -->
        <view class="form-row">
          <text class="form-row__label">毕业学校</text>
          <input
            class="form-row__input"
            type="text"
            placeholder="请输入毕业学校（选填）"
            placeholder-class="placeholder"
            v-model="form.school"
          />
        </view>
      </view>

      <view class="card">
        <text class="section-title">残疾信息</text>

        <!-- 残疾类型（多选） -->
        <view class="form-section">
          <text class="form-row__label required">残疾类型（可多选）</text>
          <view class="checkbox-grid">
            <view
              v-for="item in disabilityTypeOptions"
              :key="item.value"
              class="checkbox-item"
              :class="{ selected: form.disabilityTypes.includes(item.value) }"
              @tap="toggleDisabilityType(item.value)"
            >
              <text>{{ item.label }}</text>
            </view>
          </view>
        </view>

        <!-- 残疾等级（联动） -->
        <view class="form-row" v-if="form.disabilityTypes.length > 0" @tap="showLevelPicker = true">
          <text class="form-row__label required">残疾等级</text>
          <view class="form-row__select">
            <text :class="form.disabilityLevel ? 'value-text' : 'placeholder'">
              {{ form.disabilityLevel || '请选择残疾等级' }}
            </text>
            <text class="arrow">›</text>
          </view>
        </view>

        <!-- 残疾证照片上传 -->
        <view class="form-section">
          <text class="form-row__label required">残疾证照片</text>
          <text class="form-hint">请上传残疾证正反面，仅用于身份审核</text>
          <view class="upload-grid">
            <view
              v-for="(img, idx) in certImages"
              :key="idx"
              class="upload-item"
            >
              <image :src="img" mode="aspectFill" class="upload-item__img" />
              <view class="upload-item__del" @tap="removeCertImage(idx)">
                <text>×</text>
              </view>
            </view>
            <view
              v-if="certImages.length < 2"
              class="upload-add"
              @tap="chooseCertImage"
            >
              <text class="upload-add__icon">+</text>
              <text class="upload-add__text">上传证件</text>
            </view>
          </view>
        </view>
      </view>

      <view class="bottom-actions">
        <button class="btn-primary" @tap="handleNext" :loading="isSubmitting">
          下一步：上传简历
        </button>
      </view>
    </scroll-view>

    <!-- 学历选择器 -->
    <picker
      mode="selector"
      :range="educationOptions"
      v-if="showEducationPicker"
      @change="onEducationChange"
      @cancel="showEducationPicker = false"
    >
      <view />
    </picker>

    <!-- 残疾等级选择器 -->
    <picker
      mode="selector"
      :range="levelOptions"
      v-if="showLevelPicker"
      @change="onLevelChange"
      @cancel="showLevelPicker = false"
    >
      <view />
    </picker>
  </view>
</template>

<script setup lang="ts">
import { ref, reactive } from "vue";
import { registerBasicInfo, uploadFile } from "@/api/auth";

const genderOptions = [
  { label: "男", value: 1 },
  { label: "女", value: 2 },
  { label: "保密", value: 0 },
];

const educationOptions = ["初中及以下", "高中/中专", "大专", "本科", "硕士", "博士及以上"];

const disabilityTypeOptions = [
  { label: "肢体残疾", value: "limb" },
  { label: "视力残疾", value: "vision" },
  { label: "听力残疾", value: "hearing" },
  { label: "言语残疾", value: "speech" },
  { label: "智力残疾", value: "intellectual" },
  { label: "精神残疾", value: "mental" },
  { label: "多重残疾", value: "multiple" },
];

const levelOptions = ["一级（极重度）", "二级（重度）", "三级（中度）", "四级（轻度）"];

const form = reactive({
  phone: "",
  password: "",
  realName: "",
  gender: 0,
  age: "",
  education: "",
  school: "",
  disabilityTypes: [] as string[],
  disabilityLevel: "",
});

const certImages = ref<string[]>([]);
const showEducationPicker = ref(false);
const showLevelPicker = ref(false);
const isSubmitting = ref(false);

function toggleDisabilityType(value: string) {
  const idx = form.disabilityTypes.indexOf(value);
  if (idx > -1) {
    form.disabilityTypes.splice(idx, 1);
  } else {
    form.disabilityTypes.push(value);
  }
}

function onEducationChange(e: { detail: { value: number } }) {
  form.education = educationOptions[e.detail.value];
  showEducationPicker.value = false;
}

function onLevelChange(e: { detail: { value: number } }) {
  form.disabilityLevel = levelOptions[e.detail.value];
  showLevelPicker.value = false;
}

function chooseCertImage() {
  uni.chooseImage({
    count: 2 - certImages.value.length,
    sizeType: ["compressed"],
    sourceType: ["album", "camera"],
    success: async (res) => {
      for (const path of res.tempFilePaths) {
        try {
          const url = await uploadFile(path, "image");
          certImages.value.push(url);
        } catch {
          // 预览模式下直接用本地路径
          certImages.value.push(path);
        }
      }
    },
  });
}

function removeCertImage(idx: number) {
  certImages.value.splice(idx, 1);
}

async function handleNext() {
  if (!form.phone || form.phone.length !== 11) {
    uni.showToast({ title: "请输入正确的手机号", icon: "none" });
    return;
  }
  if (!form.realName) {
    uni.showToast({ title: "请输入真实姓名", icon: "none" });
    return;
  }
  if (form.disabilityTypes.length === 0) {
    uni.showToast({ title: "请选择残疾类型", icon: "none" });
    return;
  }
  if (certImages.value.length === 0) {
    uni.showToast({ title: "请上传残疾证照片", icon: "none" });
    return;
  }

  isSubmitting.value = true;
  try {
    await registerBasicInfo({
      phone: form.phone,
      password: form.password,
      realName: form.realName,
      gender: form.gender,
      age: Number(form.age),
      education: form.education,
      school: form.school,
      disabilityTypes: form.disabilityTypes,
      disabilityLevel: form.disabilityLevel,
      disabilityCertImages: certImages.value,
    });
    uni.navigateTo({ url: "/pages/register/resume" });
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<style lang="scss" scoped>
.page-container {
  background: #f5f5f5;
  min-height: 100vh;
}

.progress-bar {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40rpx 60rpx 16rpx;
  background: #1677ff;

  &__step {
    width: 56rpx;
    height: 56rpx;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.3);
    display: flex;
    align-items: center;
    justify-content: center;

    &.active {
      background: #ffffff;
    }

    &.done {
      background: #ffffff;
    }
  }

  &__num {
    font-size: 24rpx;
    font-weight: 700;
    color: #1677ff;
  }

  &__line {
    flex: 1;
    height: 2rpx;
    background: rgba(255, 255, 255, 0.4);
    max-width: 80rpx;
  }
}

.progress-labels {
  display: flex;
  justify-content: space-around;
  padding: 8rpx 40rpx 24rpx;
  background: #1677ff;

  text {
    font-size: 20rpx;
    color: rgba(255, 255, 255, 0.8);
  }
}

.form-scroll {
  height: calc(100vh - 180rpx);
}

.card {
  background: #fff;
  border-radius: 16rpx;
  margin: 24rpx;
  padding: 32rpx;
}

.section-title {
  font-size: 32rpx;
  font-weight: 700;
  color: #1a1a1a;
  margin-bottom: 32rpx;
  display: block;
}

.form-row {
  display: flex;
  align-items: center;
  min-height: 88rpx;
  border-bottom: 1rpx solid #f0f0f0;
  padding: 16rpx 0;

  &:last-child {
    border-bottom: none;
  }

  &__label {
    font-size: 28rpx;
    color: #333;
    width: 160rpx;
    flex-shrink: 0;

    &.required::before {
      content: "* ";
      color: #ff4d4f;
    }
  }

  &__input {
    flex: 1;
    font-size: 28rpx;
    color: #333;
    height: 60rpx;
  }

  &__select {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
}

.form-section {
  padding: 16rpx 0;
  border-bottom: 1rpx solid #f0f0f0;

  &:last-child {
    border-bottom: none;
  }
}

.form-hint {
  font-size: 22rpx;
  color: #999;
  display: block;
  margin: 8rpx 0 16rpx;
}

.value-text {
  font-size: 28rpx;
  color: #333;
}

.placeholder {
  font-size: 28rpx;
  color: #ccc;
}

.arrow {
  font-size: 36rpx;
  color: #ccc;
}

.radio-group {
  display: flex;
  gap: 20rpx;
  flex: 1;
}

.radio-item {
  padding: 12rpx 32rpx;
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

.checkbox-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
  margin-top: 16rpx;
}

.checkbox-item {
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

.upload-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 20rpx;
  margin-top: 16rpx;
}

.upload-item {
  width: 200rpx;
  height: 200rpx;
  position: relative;
  border-radius: 12rpx;
  overflow: hidden;

  &__img {
    width: 100%;
    height: 100%;
  }

  &__del {
    position: absolute;
    top: 8rpx;
    right: 8rpx;
    width: 44rpx;
    height: 44rpx;
    background: rgba(0, 0, 0, 0.6);
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 28rpx;
    color: #fff;
  }
}

.upload-add {
  width: 200rpx;
  height: 200rpx;
  border: 2rpx dashed #d0d0d0;
  border-radius: 12rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8rpx;

  &__icon {
    font-size: 56rpx;
    color: #cccccc;
    line-height: 1;
  }

  &__text {
    font-size: 24rpx;
    color: #999999;
  }
}

.bottom-actions {
  padding: 32rpx 24rpx 60rpx;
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
</style>
