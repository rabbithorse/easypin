<template>
  <view class="page-container">
    <scroll-view scroll-y class="content-scroll">
      <!-- 完整度提示 -->
      <view class="completeness-card">
        <view class="completeness-card__header">
          <text class="completeness-card__title">简历完整度</text>
          <text class="completeness-card__num">{{ completeness }}%</text>
        </view>
        <view class="completeness-bar">
          <view class="completeness-bar__fill" :style="{ width: `${completeness}%` }" />
        </view>
        <text class="completeness-card__tip" v-if="completeness < 100">
          继续完善简历，提升求职成功率
        </text>
      </view>

      <!-- 基本信息 -->
      <view class="resume-section">
        <view class="resume-section__header">
          <text class="resume-section__title">基本信息</text>
          <text class="resume-section__edit" @tap="editSection('basic')">编辑</text>
        </view>
        <view class="resume-section__content">
          <view class="info-grid">
            <view class="info-item">
              <text class="info-item__label">姓名</text>
              <text class="info-item__value">{{ userInfo?.realName || '未填写' }}</text>
            </view>
            <view class="info-item">
              <text class="info-item__label">性别</text>
              <text class="info-item__value">{{ genderText }}</text>
            </view>
            <view class="info-item">
              <text class="info-item__label">学历</text>
              <text class="info-item__value">{{ userInfo?.education || '未填写' }}</text>
            </view>
            <view class="info-item">
              <text class="info-item__label">残疾类型</text>
              <text class="info-item__value">{{ disabilityText }}</text>
            </view>
            <view class="info-item">
              <text class="info-item__label">残疾等级</text>
              <text class="info-item__value">{{ userInfo?.disabilityLevel || '未填写' }}</text>
            </view>
          </view>
        </view>
      </view>

      <!-- 工作经历 -->
      <view class="resume-section">
        <view class="resume-section__header">
          <text class="resume-section__title">工作经历</text>
          <text class="resume-section__edit" @tap="editSection('experience')">编辑</text>
        </view>
        <view class="resume-section__content">
          <view v-if="workExperiences.length > 0">
            <view
              v-for="(exp, idx) in workExperiences"
              :key="idx"
              class="exp-item"
            >
              <view class="exp-item__timeline-dot" />
              <view class="exp-item__content">
                <view class="exp-item__row1">
                  <text class="exp-item__position">{{ exp.position }}</text>
                  <text class="exp-item__duration">{{ exp.startDate }} ~ {{ exp.endDate || '至今' }}</text>
                </view>
                <text class="exp-item__company">{{ exp.company }}</text>
                <text class="exp-item__desc" v-if="exp.description">{{ exp.description }}</text>
              </view>
            </view>
          </view>
          <view v-else class="empty-hint">
            <text>暂未添加工作经历，</text>
            <text class="empty-hint__link" @tap="editSection('experience')">点击添加</text>
          </view>
        </view>
      </view>

      <!-- 工作领域 -->
      <view class="resume-section">
        <view class="resume-section__header">
          <text class="resume-section__title">期望工作领域</text>
          <text class="resume-section__edit" @tap="editSection('fields')">编辑</text>
        </view>
        <view class="resume-section__content">
          <view class="tag-wrap">
            <view
              v-for="field in jobFields"
              :key="field"
              class="tag-item"
            >
              <text>{{ field }}</text>
            </view>
            <text v-if="jobFields.length === 0" class="empty-text">未设置</text>
          </view>
        </view>
      </view>

      <!-- 特殊技能 -->
      <view class="resume-section">
        <view class="resume-section__header">
          <text class="resume-section__title">特殊技能</text>
          <text class="resume-section__edit" @tap="editSection('skills')">编辑</text>
        </view>
        <view class="resume-section__content">
          <view class="tag-wrap">
            <view
              v-for="skill in skills"
              :key="skill"
              class="tag-item tag-item--skill"
            >
              <text>{{ skill }}</text>
            </view>
            <text v-if="skills.length === 0" class="empty-text">未添加</text>
          </view>
        </view>
      </view>

      <!-- 能力亮点 -->
      <view class="resume-section">
        <view class="resume-section__header">
          <text class="resume-section__title">能力亮点</text>
          <text class="resume-section__edit" @tap="editSection('highlights')">编辑</text>
        </view>
        <view class="resume-section__content">
          <text v-if="highlights" class="highlights-text">{{ highlights }}</text>
          <text v-else class="empty-text">未填写</text>
        </view>
      </view>

      <view style="height: 60rpx;" />
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from "vue";
import { onShow } from "@dcloudio/uni-app";
import { useAuthStore } from "@/store/auth";

const authStore = useAuthStore();
const userInfo = computed(() => authStore.userInfo);

// 模拟简历数据（实际从 API 拉取）
const completeness = ref(65);
const workExperiences = ref([
  {
    company: "某科技公司",
    position: "行政助理",
    startDate: "2021-06",
    endDate: "2023-08",
    description: "负责日常行政事务、文件整理及会议安排。",
  },
]);
const jobFields = ref(["行政/文员", "客服/销售"]);
const skills = ref(["Office办公", "文案写作", "手语"]);
const highlights = ref("具备出色的文字能力和细致工作态度，适应能力强，工作认真负责。");

const genderText = computed(() => {
  const map: Record<number, string> = { 0: "保密", 1: "男", 2: "女" };
  return map[userInfo.value?.gender || 0] || "未填写";
});

const disabilityText = computed(() => {
  const types = userInfo.value?.disabilityTypes || [];
  const map: Record<string, string> = {
    limb: "肢体残疾",
    vision: "视力残疾",
    hearing: "听力残疾",
    speech: "言语残疾",
    intellectual: "智力残疾",
    mental: "精神残疾",
    multiple: "多重残疾",
  };
  return types.map((t) => map[t] || t).join("、") || "未填写";
});

function editSection(section: string) {
  uni.navigateTo({ url: `/pages/register/basic-info?editSection=${section}` });
}

onShow(() => {
  // 重新计算完整度
});
</script>

<style lang="scss" scoped>
.page-container {
  background: #f5f5f5;
  height: 100vh;
}

.content-scroll {
  height: 100%;
}

.completeness-card {
  background: #1677ff;
  padding: 32rpx;
  margin-bottom: 16rpx;

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 16rpx;
  }

  &__title {
    font-size: 28rpx;
    color: rgba(255, 255, 255, 0.85);
  }

  &__num {
    font-size: 40rpx;
    font-weight: 700;
    color: #fff;
  }

  &__tip {
    font-size: 22rpx;
    color: rgba(255, 255, 255, 0.75);
    display: block;
    margin-top: 12rpx;
  }
}

.completeness-bar {
  height: 8rpx;
  background: rgba(255, 255, 255, 0.25);
  border-radius: 4rpx;
  overflow: hidden;

  &__fill {
    height: 100%;
    background: #fff;
    border-radius: 4rpx;
    transition: width 0.3s;
  }
}

.resume-section {
  background: #fff;
  border-radius: 16rpx;
  margin: 0 24rpx 16rpx;
  overflow: hidden;

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 28rpx 32rpx;
    border-bottom: 1rpx solid #f5f5f5;
  }

  &__title {
    font-size: 30rpx;
    font-weight: 700;
    color: #1a1a1a;
  }

  &__edit {
    font-size: 26rpx;
    color: #1677ff;
  }

  &__content {
    padding: 24rpx 32rpx;
  }
}

.info-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 0;
}

.info-item {
  width: 50%;
  padding: 12rpx 0;

  &__label {
    display: block;
    font-size: 22rpx;
    color: #999;
    margin-bottom: 6rpx;
  }

  &__value {
    display: block;
    font-size: 28rpx;
    color: #333;
  }
}

.exp-item {
  display: flex;
  gap: 20rpx;
  padding-bottom: 24rpx;
  position: relative;

  &:last-child {
    padding-bottom: 0;
  }

  &__timeline-dot {
    width: 16rpx;
    height: 16rpx;
    border-radius: 50%;
    background: #1677ff;
    flex-shrink: 0;
    margin-top: 12rpx;
  }

  &__content {
    flex: 1;
    padding-bottom: 24rpx;
    border-bottom: 1rpx solid #f5f5f5;
  }

  &:last-child &__content {
    border-bottom: none;
    padding-bottom: 0;
  }

  &__row1 {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8rpx;
  }

  &__position {
    font-size: 30rpx;
    font-weight: 600;
    color: #1a1a1a;
  }

  &__duration {
    font-size: 22rpx;
    color: #999;
  }

  &__company {
    display: block;
    font-size: 26rpx;
    color: #666;
    margin-bottom: 8rpx;
  }

  &__desc {
    font-size: 26rpx;
    color: #444;
    line-height: 1.6;
    display: block;
  }
}

.tag-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}

.tag-item {
  padding: 10rpx 24rpx;
  background: #e6f0ff;
  border-radius: 32rpx;

  text {
    font-size: 26rpx;
    color: #1677ff;
  }

  &--skill {
    background: #e8f7ee;

    text {
      color: #1a9b4e;
    }
  }
}

.empty-hint {
  display: flex;
  align-items: center;

  text {
    font-size: 28rpx;
    color: #999;
  }

  &__link {
    color: #1677ff;
  }
}

.empty-text {
  font-size: 28rpx;
  color: #ccc;
}

.highlights-text {
  font-size: 28rpx;
  color: #444;
  line-height: 1.8;
  display: block;
}
</style>
