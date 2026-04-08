<template>
  <view class="a11y-tag" :class="[`a11y-tag--${type}`]">
    <text class="a11y-tag__icon" v-if="icon">{{ icon }}</text>
    <text class="a11y-tag__label">{{ label }}</text>
  </view>
</template>

<script setup lang="ts">
import { computed } from "vue";

interface Props {
  label: string;
  type?: "green" | "blue" | "orange" | "purple";
}

const props = withDefaults(defineProps<Props>(), {
  type: "green",
});

// 根据标签文字自动选择图标
const icon = computed(() => {
  const iconMap: Record<string, string> = {
    无障碍通道: "♿",
    无障碍卫生间: "🚻",
    无障碍停车位: "🅿",
    电梯: "🛗",
    盲道: "👁",
    手语支持: "🤟",
    轮椅友好: "♿",
    远程办公: "💻",
    弹性工时: "⏰",
    配备助手: "🤝",
  };
  return iconMap[props.label] || "";
});
</script>

<style lang="scss" scoped>
.a11y-tag {
  display: inline-flex;
  align-items: center;
  gap: 6rpx;
  padding: 6rpx 16rpx;
  border-radius: 32rpx;
  font-size: 22rpx;
  line-height: 1.2;

  &--green {
    background-color: #e8f7ee;
    color: #1a9b4e;
  }

  &--blue {
    background-color: #e6f0ff;
    color: #1677ff;
  }

  &--orange {
    background-color: #fff3e8;
    color: #e6751a;
  }

  &--purple {
    background-color: #f3eeff;
    color: #7b3fe4;
  }

  &__icon {
    font-size: 22rpx;
  }

  &__label {
    font-size: 22rpx;
    font-weight: 500;
  }
}
</style>
