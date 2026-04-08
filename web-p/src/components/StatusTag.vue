<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ status: string }>()

const statusConfig: Record<string, { type: string; label: string }> = {
  PENDING: { type: 'warning', label: '待审核' },
  ACTIVE: { type: 'success', label: '正常' },
  REJECTED: { type: 'danger', label: '已拒绝' },
  BANNED: { type: 'danger', label: '已封禁' },
  APPLIED: { type: 'info', label: '已投递' },
  VIEWED: { type: 'primary', label: '已查看' },
  INTERVIEW: { type: 'warning', label: '面试' },
  HIRED: { type: 'success', label: '已录用' },
  OPEN: { type: 'danger', label: '待处理' },
  PROCESSING: { type: 'warning', label: '处理中' },
  RESOLVED: { type: 'success', label: '已解决' },
  DRAFT: { type: 'info', label: '草稿' },
  PUBLISHED: { type: 'success', label: '已发布' },
  HIGH: { type: 'danger', label: '高' },
  MEDIUM: { type: 'warning', label: '中' },
  LOW: { type: 'info', label: '低' },
  CLOSED: { type: 'info', label: '已关闭' },
  CONFIRMED: { type: 'success', label: '已确认' },
  CANCELLED: { type: 'danger', label: '已取消' },
  COMPLETED: { type: 'success', label: '已完成' },
  INACTIVE: { type: 'info', label: '已下线' },
  SENT: { type: 'success', label: '已发送' },
  SCHEDULED: { type: 'warning', label: '待发送' },
  FAILED: { type: 'danger', label: '发送失败' },
}

const config = computed(() => statusConfig[props.status] ?? { type: 'info', label: props.status })
</script>

<template>
  <el-tag :type="(config.type as any)">{{ config.label }}</el-tag>
</template>
