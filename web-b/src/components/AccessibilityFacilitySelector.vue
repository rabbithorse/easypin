<template>
  <div class="facility-selector">
    <template v-for="(group, gKey) in displayGroups" :key="gKey">
      <div class="facility-group">
        <div class="group-title">{{ group.label }}</div>
        <div class="facility-grid">
          <el-tooltip
            v-for="item in group.items"
            :key="item.value"
            :content="item.description"
            placement="top"
          >
            <label
              class="facility-card"
              :class="{ selected: selectedValues.includes(item.value) }"
              @click="toggle(item.value)"
            >
              <span class="facility-icon">{{ item.icon }}</span>
              <span class="facility-label">{{ item.label }}</span>
              <el-icon class="check-icon" v-if="selectedValues.includes(item.value)">
                <CircleCheckFilled />
              </el-icon>
            </label>
          </el-tooltip>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
interface Facility {
  value: string
  icon: string
  label: string
  description: string
}

interface FacilityGroup {
  label: string
  items: Facility[]
}

interface Props {
  modelValue: string[]
  category?: 'all' | 'physical' | 'office' | 'culture'
}

const props = withDefaults(defineProps<Props>(), { category: 'all' })
const emit = defineEmits<{ 'update:modelValue': [val: string[]] }>()

const allGroups: Record<string, FacilityGroup> = {
  physical: {
    label: '物理设施',
    items: [
      { value: 'ramp', icon: '♿', label: '无障碍坡道', description: '楼梯旁设有专用无障碍坡道，方便轮椅通行' },
      { value: 'elevator', icon: '🛗', label: '无障碍电梯', description: '配备无障碍电梯，带盲文按钮和语音播报' },
      { value: 'tactile_path', icon: '👆', label: '盲道', description: '办公区域设有完整盲道引导系统' },
      { value: 'accessible_parking', icon: '🅿️', label: '无障碍停车位', description: '设有专用无障碍停车位，靠近入口' },
      { value: 'low_counter', icon: '🔽', label: '低位服务台', description: '前台设有低位服务台，方便轮椅用户' },
    ],
  },
  office: {
    label: '办公设备',
    items: [
      { value: 'screen_reader_pc', icon: '🖥️', label: '屏幕阅读器电脑', description: '配备安装屏幕阅读软件的电脑，适合视障员工' },
      { value: 'hearing_device', icon: '👂', label: '助听设备', description: '提供助听设备和声音放大系统' },
      { value: 'adjustable_desk', icon: '🪑', label: '可调节办公桌', description: '提供高度可调节的办公桌椅' },
      { value: 'sign_language', icon: '🤟', label: '手语翻译支持', description: '可提供专业手语翻译人员支持' },
    ],
  },
  culture: {
    label: '企业文化',
    items: [
      { value: 'flexible_hours', icon: '⏰', label: '弹性工时', description: '提供弹性上下班时间，满足不同需求' },
      { value: 'remote_work', icon: '🏠', label: '远程办公支持', description: '支持全部或部分时间远程工作' },
      { value: 'accessibility_training', icon: '📚', label: '无障碍意识培训', description: '定期开展无障碍意识培训，营造包容环境' },
    ],
  },
}

const displayGroups = computed(() => {
  if (props.category === 'all') return allGroups
  return { [props.category]: allGroups[props.category] }
})

const selectedValues = computed(() => props.modelValue || [])

function toggle(value: string) {
  const current = [...selectedValues.value]
  const idx = current.indexOf(value)
  if (idx === -1) {
    current.push(value)
  } else {
    current.splice(idx, 1)
  }
  emit('update:modelValue', current)
}
</script>

<style scoped>
.facility-selector { display: flex; flex-direction: column; gap: 20px; }
.facility-group { }
.group-title {
  font-size: 13px;
  font-weight: 600;
  color: #666;
  margin-bottom: 10px;
  padding-bottom: 6px;
  border-bottom: 1px solid #eee;
}
.facility-grid { display: flex; flex-wrap: wrap; gap: 8px; }
.facility-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 10px 14px;
  border: 1.5px solid #e4e7ed;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
  background: #fff;
  min-width: 90px;
  position: relative;
  user-select: none;
}
.facility-card:hover { border-color: #409eff; background: #f0f7ff; }
.facility-card.selected { border-color: #409eff; background: #ecf5ff; }
.facility-icon { font-size: 20px; }
.facility-label { font-size: 12px; color: #333; text-align: center; white-space: nowrap; }
.check-icon {
  position: absolute;
  top: 4px;
  right: 4px;
  color: #409eff;
  font-size: 14px;
}
</style>
