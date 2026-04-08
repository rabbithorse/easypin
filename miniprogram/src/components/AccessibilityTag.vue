<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ tag: string }>()

const configs = [
  { name: '无障碍坡道', color: '#4B7BEC', bg: '#EFF3FF' },
  { name: '电梯',       color: '#4B7BEC', bg: '#EFF3FF' },
  { name: '手语支持',   color: '#20BF6B', bg: '#E8F8F0' },
  { name: '屏幕阅读器', color: '#8854D0', bg: '#F4F0FF' },
  { name: '弹性工时',   color: '#FD9644', bg: '#FFF4ED' },
  { name: '远程办公',   color: '#26C6DA', bg: '#E0F7FA' },
  { name: '盲文设施',   color: '#8854D0', bg: '#F4F0FF' },
  { name: '无障碍停车', color: '#4B7BEC', bg: '#EFF3FF' },
  { name: '助听设备',   color: '#20BF6B', bg: '#E8F8F0' },
]

const config = computed(() =>
  configs.find(c => c.name === props.tag) ?? { color: '#4B7BEC', bg: '#EFF3FF' }
)
</script>

<template>
  <view class="a11y-tag" :style="{ background: config.bg }">
    <text class="tag-text" :style="{ color: config.color }">{{ tag }}</text>
  </view>
</template>

<style lang="scss" scoped>
.a11y-tag {
  display: inline-flex;
  align-items: center;
  padding: 6rpx 16rpx;
  border-radius: 8rpx;

  .tag-text {
    font-size: 22rpx;
    font-weight: 500;
  }
}
</style>
