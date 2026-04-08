<template>
  <view class="page-container">
    <view class="step-header">
      <text class="step-header__title">第3步：补充资料</text>
      <text class="step-header__sub">展示您的特殊技能和资质，提升求职成功率</text>
    </view>

    <scroll-view scroll-y class="form-scroll">
      <!-- 特殊技能 -->
      <view class="card">
        <text class="section-title">特殊技能</text>
        <text class="section-hint">请选择您具备的技能（可多选）</text>
        <view class="tag-grid">
          <view
            v-for="skill in skillOptions"
            :key="skill"
            class="tag-item"
            :class="{ selected: selectedSkills.includes(skill) }"
            @tap="toggleSkill(skill)"
          >
            <text>{{ skill }}</text>
          </view>
        </view>

        <!-- 自定义技能输入 -->
        <view class="custom-skill-row">
          <input
            class="custom-skill-input"
            placeholder="添加自定义技能..."
            placeholder-class="placeholder"
            v-model="customSkill"
            @confirm="addCustomSkill"
          />
          <text class="custom-skill-add" @tap="addCustomSkill">添加</text>
        </view>
      </view>

      <!-- 资格证书 -->
      <view class="card">
        <text class="section-title">资格证书</text>
        <text class="section-hint">上传您的相关证书，增加信任度（选填）</text>
        <view class="cert-list">
          <view
            v-for="(cert, idx) in certItems"
            :key="idx"
            class="cert-item"
          >
            <image :src="cert.imageUrl" mode="aspectFill" class="cert-item__img" />
            <view class="cert-item__info">
              <input
                class="cert-item__name"
                placeholder="证书名称"
                placeholder-class="placeholder"
                v-model="cert.name"
              />
            </view>
            <view class="cert-item__del" @tap="removeCert(idx)">
              <text>×</text>
            </view>
          </view>
        </view>

        <view class="upload-cert-btn" @tap="uploadCert">
          <text class="upload-cert-btn__icon">+</text>
          <text class="upload-cert-btn__text">上传证书照片</text>
        </view>
      </view>

      <!-- 能力亮点 -->
      <view class="card">
        <text class="section-title">能力亮点</text>
        <text class="section-hint">用一段话介绍您的核心优势（建议100字以内）</text>
        <textarea
          class="highlights-input"
          placeholder="例如：我虽然有肢体障碍，但具备出色的文字能力和细致的工作态度，曾在某公司负责文案策划工作…"
          placeholder-class="placeholder"
          v-model="highlights"
          :maxlength="200"
          auto-height
          show-confirm-bar
        />
        <text class="word-count">{{ highlights.length }}/200</text>
      </view>

      <view class="bottom-actions">
        <button class="btn-outline" @tap="handleSkip">跳过，直接提交</button>
        <button class="btn-primary" @tap="handleSubmit" :loading="isSubmitting">
          提交审核
        </button>
      </view>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { ref, reactive } from "vue";
import { registerExtraInfo, uploadFile } from "@/api/auth";

const skillOptions = [
  "手语",
  "盲文",
  "辅助技术操作",
  "语音输入",
  "眼动追踪",
  "单手打字",
  "屏幕阅读",
  "手势控制",
  "Office办公",
  "数据录入",
  "电话客服",
  "网络直播",
  "视频剪辑",
  "平面设计",
  "编程开发",
  "会计核算",
  "客户服务",
  "文案写作",
];

const selectedSkills = ref<string[]>([]);
const customSkill = ref("");

interface CertItem {
  imageUrl: string;
  name: string;
}

const certItems = reactive<CertItem[]>([]);
const highlights = ref("");
const isSubmitting = ref(false);

function toggleSkill(skill: string) {
  const idx = selectedSkills.value.indexOf(skill);
  if (idx > -1) {
    selectedSkills.value.splice(idx, 1);
  } else {
    selectedSkills.value.push(skill);
  }
}

function addCustomSkill() {
  const val = customSkill.value.trim();
  if (val && !selectedSkills.value.includes(val)) {
    selectedSkills.value.push(val);
    customSkill.value = "";
  }
}

async function uploadCert() {
  uni.chooseImage({
    count: 1,
    sizeType: ["compressed"],
    sourceType: ["album", "camera"],
    success: async (res) => {
      const path = res.tempFilePaths[0];
      let url = path;
      try {
        url = await uploadFile(path, "image");
      } catch {
        // 降级使用本地路径
      }
      certItems.push({ imageUrl: url, name: "" });
    },
  });
}

function removeCert(idx: number) {
  certItems.splice(idx, 1);
}

async function handleSubmit() {
  isSubmitting.value = true;
  try {
    await registerExtraInfo({
      skills: selectedSkills.value,
      certImages: certItems.map((c) => c.imageUrl),
      highlights: highlights.value,
    });
    uni.redirectTo({ url: "/pages/register/pending" });
  } finally {
    isSubmitting.value = false;
  }
}

function handleSkip() {
  registerExtraInfo({
    skills: selectedSkills.value,
    certImages: [],
    highlights: highlights.value,
  }).finally(() => {
    uni.redirectTo({ url: "/pages/register/pending" });
  });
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
    color: #fff;
    margin-bottom: 8rpx;
  }

  &__sub {
    font-size: 26rpx;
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

.tag-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
  margin-bottom: 24rpx;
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

.custom-skill-row {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 16rpx;
  background: #f8f9fa;
  border-radius: 12rpx;
}

.custom-skill-input {
  flex: 1;
  height: 56rpx;
  font-size: 26rpx;
  color: #333;
}

.custom-skill-add {
  font-size: 26rpx;
  color: #1677ff;
  font-weight: 600;
  padding: 0 16rpx;
}

.cert-list {
  margin-bottom: 24rpx;
}

.cert-item {
  display: flex;
  align-items: center;
  gap: 20rpx;
  margin-bottom: 16rpx;
  padding: 16rpx;
  background: #f8f9fa;
  border-radius: 12rpx;

  &__img {
    width: 100rpx;
    height: 100rpx;
    border-radius: 8rpx;
    flex-shrink: 0;
  }

  &__info {
    flex: 1;
  }

  &__name {
    font-size: 26rpx;
    color: #333;
    height: 56rpx;
    width: 100%;
  }

  &__del {
    width: 48rpx;
    height: 48rpx;
    background: #ff4d4f;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #fff;
    font-size: 28rpx;
    flex-shrink: 0;
  }
}

.upload-cert-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12rpx;
  height: 88rpx;
  border: 2rpx dashed #d0d0d0;
  border-radius: 12rpx;

  &__icon {
    font-size: 40rpx;
    color: #999;
    line-height: 1;
  }

  &__text {
    font-size: 26rpx;
    color: #999;
  }
}

.highlights-input {
  width: 100%;
  min-height: 200rpx;
  font-size: 28rpx;
  color: #333;
  line-height: 1.7;
  margin-top: 8rpx;
}

.word-count {
  display: block;
  text-align: right;
  font-size: 22rpx;
  color: #999;
  margin-top: 8rpx;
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

.placeholder {
  color: #ccc;
  font-size: 26rpx;
}
</style>
