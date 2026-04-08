<template>
  <el-tag :type="tagType" :size="size" disable-transitions>{{ label }}</el-tag>
</template>

<script setup lang="ts">
interface Props {
  status: string
  size?: 'large' | 'default' | 'small'
}

const props = withDefaults(defineProps<Props>(), { size: 'default' })

const statusMap: Record<string, { label: string; type: '' | 'success' | 'warning' | 'danger' | 'info' | 'primary' }> = {
  PENDING: { label: '审核中', type: 'warning' },
  ACTIVE: { label: '招聘中', type: 'success' },
  REJECTED: { label: '已拒绝', type: 'danger' },
  BANNED: { label: '已封禁', type: 'danger' },
  CLOSED: { label: '已关闭', type: 'info' },
  NORMAL: { label: '正常', type: 'success' },
  APPLIED: { label: '待处理', type: 'info' },
  VIEWED: { label: '已查看', type: 'primary' },
  CONSIDERING: { label: '考虑中', type: 'warning' },
  CHATTED: { label: '已沟通', type: 'info' },
  INTERVIEW: { label: '邀约面试', type: 'warning' },
  UNSUITABLE: { label: '不合适', type: 'danger' },
  HIRED: { label: '已录用', type: 'success' },
}

const label = computed(() => statusMap[props.status]?.label || props.status)
const tagType = computed(() => statusMap[props.status]?.type || undefined)
</script>
