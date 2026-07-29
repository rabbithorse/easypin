<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ tag: string }>()

// Canonical value → Chinese label mapping. Keys mirror the English
// snake_case values stored by the backend / web-b AccessibilityFacilitySelector.
// Keep in sync with web-b/src/components/AccessibilityFacilitySelector.vue.
const tagMap: Record<string, { label: string; color: string; bg: string }> = {
  // 物理设施
  ramp:               { label: '无障碍坡道',   color: '#4B7BEC', bg: '#EFF3FF' },
  elevator:           { label: '无障碍电梯',   color: '#4B7BEC', bg: '#EFF3FF' },
  tactile_path:      { label: '盲道',         color: '#4B7BEC', bg: '#EFF3FF' },
  accessible_parking:{ label: '无障碍停车位', color: '#4B7BEC', bg: '#EFF3FF' },
  low_counter:       { label: '低位服务台',   color: '#4B7BEC', bg: '#EFF3FF' },
  // 办公设备
  screen_reader_pc:  { label: '屏幕阅读器',   color: '#8854D0', bg: '#F4F0FF' },
  hearing_device:    { label: '助听设备',     color: '#20BF6B', bg: '#E8F8F0' },
  adjustable_desk:   { label: '可调节办公桌', color: '#8854D0', bg: '#F4F0FF' },
  sign_language:     { label: '手语支持',     color: '#20BF6B', bg: '#E8F8F0' },
  // 企业文化
  flexible_hours:    { label: '弹性工时',     color: '#FD9644', bg: '#FFF4ED' },
  remote_work:       { label: '远程办公',     color: '#26C6DA', bg: '#E0F7FA' },
  accessibility_training: { label: '无障碍意识培训', color: '#FD9644', bg: '#FFF4ED' },
}

const fallback = { label: props.tag, color: '#4B7BEC', bg: '#EFF3FF' }

const config = computed(() => tagMap[props.tag] ?? fallback)
</script>

<template>
  <view class="a11y-tag" :style="{ background: config.bg }">
    <text class="tag-text" :style="{ color: config.color }">{{ config.label }}</text>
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
