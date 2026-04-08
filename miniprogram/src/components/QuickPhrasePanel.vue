<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  visible: boolean
  phrases: Array<{ id: string; category: string; content: string }>
}>()
const emit = defineEmits<{
  close: []
  select: [content: string]
}>()

const groupedPhrases = computed(() => {
  const groups: Record<string, typeof props.phrases> = {}
  for (const p of props.phrases) {
    if (!groups[p.category]) groups[p.category] = []
    groups[p.category].push(p)
  }
  return groups
})
</script>

<template>
  <view v-if="visible" class="phrase-overlay" @tap="emit('close')">
    <view class="phrase-panel" @tap.stop>
      <view class="panel-header">
        <text class="panel-title">快捷回复</text>
        <text class="close-btn" @tap="emit('close')">✕</text>
      </view>
      <scroll-view scroll-y class="panel-body">
        <view v-for="(items, category) in groupedPhrases" :key="category" class="phrase-group">
          <text class="group-title">{{ category }}</text>
          <view
            v-for="phrase in items"
            :key="phrase.id"
            class="phrase-item"
            @tap="emit('select', phrase.content)"
          >
            <text>{{ phrase.content }}</text>
          </view>
        </view>
      </scroll-view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.phrase-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.4);
  z-index: 1000;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
}

.phrase-panel {
  background: #fff;
  border-radius: 24rpx 24rpx 0 0;
  max-height: 60vh;
  display: flex;
  flex-direction: column;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 24rpx 32rpx;
  border-bottom: 1rpx solid #eee;
}

.panel-title {
  font-size: 30rpx;
  font-weight: 600;
}

.close-btn {
  font-size: 28rpx;
  color: #999;
  padding: 8rpx;
  min-height: 88rpx;
  min-width: 88rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}

.panel-body {
  flex: 1;
  padding: 16rpx;
  overflow-y: auto;
}

.phrase-group {
  margin-bottom: 16rpx;
}

.group-title {
  font-size: 22rpx;
  color: #999;
  padding: 8rpx 16rpx;
  display: block;
}

.phrase-item {
  padding: 20rpx 24rpx;
  border-radius: 12rpx;
  background: #F5F6FA;
  margin-bottom: 8rpx;
  font-size: 28rpx;
  color: #333;
  min-height: 88rpx;
  display: flex;
  align-items: center;

  &:active {
    background: #EFF3FF;
    color: #4B7BEC;
  }
}
</style>
