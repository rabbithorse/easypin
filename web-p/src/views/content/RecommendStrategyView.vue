<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import {
  getStrategies, createStrategy,
  deleteStrategy, toggleStrategy
} from '@/api/content'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance } from 'element-plus'

import { Plus } from '@element-plus/icons-vue'
const loading = ref(false)
const list = ref<any[]>([])

// Edit dialog
const dialogVisible = ref(false)
const isEdit = ref(false)
const editId = ref('')
const formRef = ref<FormInstance>()
const form = reactive({
  name: '',
  type: 'JOB_WEIGHT',
  condition_type: 'DISABILITY_TYPE',
  condition_value: '',
  weight_delta: 10,
  description: '',
  enabled: true,
})
const formLoading = ref(false)

// Preview
const previewUserId = ref('')
const previewResult = ref<any[]>([])
const previewLoading = ref(false)

const typeLabels: Record<string, string> = {
  JOB_WEIGHT: '岗位权重',
  COMPANY_WEIGHT: '企业权重',
}

const conditionLabels: Record<string, string> = {
  DISABILITY_TYPE: '残疾类型',
  REGION: '地区',
  EDUCATION: '学历',
  AGE_RANGE: '年龄段',
  WORK_EXPERIENCE: '工作经验',
}

async function loadData() {
  loading.value = true
  try {
    const res: any = await getStrategies()
    list.value = res?.items ?? res ?? []
  } catch {
    list.value = []
  } finally {
    loading.value = false
  }
}

function openCreate() {
  isEdit.value = false
  editId.value = ''
  Object.assign(form, {
    name: '', type: 'JOB_WEIGHT', condition_type: 'DISABILITY_TYPE',
    condition_value: '', weight_delta: 10, description: '', enabled: true
  })
  dialogVisible.value = true
}

function openEdit(row: any) {
  isEdit.value = true
  editId.value = row.id
  Object.assign(form, {
    name: row.name,
    type: row.type,
    condition_type: row.condition_type,
    condition_value: row.condition_value,
    weight_delta: row.weight_delta,
    description: row.description ?? '',
    enabled: row.enabled,
  })
  dialogVisible.value = true
}

async function submitForm() {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  formLoading.value = true
  try {
    const data = {
      name: form.name,
      type: form.type,
      condition: { type: form.condition_type, value: form.condition_value },
      weight_delta: form.weight_delta,
      description: form.description,
      enabled: form.enabled,
    }
    await createStrategy(data)
    ElMessage.success(isEdit.value ? '已创建新策略（替代原策略请手动删除旧条目）' : '创建成功')
    dialogVisible.value = false
    loadData()
  } finally {
    formLoading.value = false
  }
}

async function handleDelete(row: any) {
  try {
    await ElMessageBox.confirm(`确认删除策略「${row.name}」？`, '确认', { type: 'warning' })
    await deleteStrategy(row.id)
    ElMessage.success('删除成功')
    loadData()
  } catch {}
}

async function handleToggle(row: any) {
  try {
    await toggleStrategy(row.id, !row.enabled)
    ElMessage.success(row.enabled ? '已禁用' : '已启用')
    loadData()
  } catch {}
}

function runPreview() {
  ElMessage.warning('预览功能暂未开放')
}

onMounted(loadData)
</script>

<template>
  <div class="page-container">
    <div class="page-header">
      <span class="page-title">推荐策略管理</span>
      <el-button type="primary" :icon="Plus" @click="openCreate">新增策略</el-button>
    </div>

    <el-row :gutter="16">
      <!-- Strategy List -->
      <el-col :span="16">
        <el-card shadow="never" v-loading="loading">
          <el-table :data="list" border stripe>
            <el-table-column prop="name" label="策略名称" min-width="150" />
            <el-table-column label="类型" width="110">
              <template #default="{ row }">
                <el-tag size="small">{{ typeLabels[row.type] ?? row.type }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="条件" min-width="160" show-overflow-tooltip>
              <template #default="{ row }">
                <span>{{ conditionLabels[row.condition_type ?? row.condition?.type] ?? (row.condition_type ?? row.condition?.type) }}：{{ row.condition_value ?? row.condition?.value }}</span>
              </template>
            </el-table-column>
            <el-table-column label="权重变化" width="100">
              <template #default="{ row }">
                <span :style="{ color: row.weight_delta > 0 ? '#67c23a' : '#f56c6c', fontWeight: 600 }">
                  {{ row.weight_delta > 0 ? '+' : '' }}{{ row.weight_delta }}
                </span>
              </template>
            </el-table-column>
            <el-table-column label="状态" width="90">
              <template #default="{ row }">
                <el-switch
                  :model-value="row.enabled"
                  @change="handleToggle(row)"
                  size="small"
                />
              </template>
            </el-table-column>
            <el-table-column label="操作" width="120" fixed="right">
              <template #default="{ row }">
                <el-button size="small" link type="primary" @click="openEdit(row)">编辑</el-button>
                <el-button size="small" link type="danger" @click="handleDelete(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>

      <!-- Preview Panel -->
      <el-col :span="8">
        <el-card shadow="never">
          <template #header><span style="font-weight: 600">推荐效果预览</span></template>
          <div style="display: flex; gap: 8px; margin-bottom: 16px">
            <el-input v-model="previewUserId" placeholder="输入用户ID" clearable />
            <el-button type="primary" :loading="previewLoading" @click="runPreview">预览</el-button>
          </div>
          <div v-if="previewResult.length">
            <div style="font-size: 12px; color: #888; margin-bottom: 8px">模拟推荐结果（Top {{ previewResult.length }}）</div>
            <div
              v-for="(job, i) in previewResult"
              :key="job.id ?? i"
              style="padding: 8px; border: 1px solid #f0f0f0; border-radius: 6px; margin-bottom: 8px"
            >
              <div style="font-size: 13px; font-weight: 500">{{ i + 1 }}. {{ job.title ?? job.name }}</div>
              <div style="font-size: 12px; color: #888">{{ job.company_name }}</div>
              <div v-if="job.score" style="font-size: 11px; color: #409eff">综合分: {{ job.score }}</div>
            </div>
          </div>
          <el-empty v-else description="输入用户ID后点击预览" :image-size="60" />
        </el-card>
      </el-col>
    </el-row>

    <!-- Edit Dialog -->
    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑策略' : '新增推荐策略'"
      width="520px"
    >
      <el-form ref="formRef" :model="form" label-width="100px">
        <el-form-item label="策略名称" prop="name" :rules="[{ required: true, message: '请输入名称' }]">
          <el-input v-model="form.name" placeholder="如：视力残疾优先" />
        </el-form-item>
        <el-form-item label="策略类型">
          <el-select v-model="form.type" style="width: 100%">
            <el-option label="岗位权重" value="JOB_WEIGHT" />
            <el-option label="企业权重" value="COMPANY_WEIGHT" />
          </el-select>
        </el-form-item>
        <el-form-item label="条件类型">
          <el-select v-model="form.condition_type" style="width: 100%">
            <el-option label="残疾类型" value="DISABILITY_TYPE" />
            <el-option label="地区" value="REGION" />
            <el-option label="学历" value="EDUCATION" />
            <el-option label="年龄段" value="AGE_RANGE" />
            <el-option label="工作经验" value="WORK_EXPERIENCE" />
          </el-select>
        </el-form-item>
        <el-form-item label="条件值">
          <el-input v-model="form.condition_value" placeholder="如：VISUAL（视力残疾）" />
        </el-form-item>
        <el-form-item label="权重变化">
          <el-input-number v-model="form.weight_delta" :min="-100" :max="100" :step="5" />
          <span style="margin-left: 8px; font-size: 12px; color: #888">正数提权，负数降权</span>
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="form.description" type="textarea" :rows="3" placeholder="策略说明..." />
        </el-form-item>
        <el-form-item label="启用状态">
          <el-switch v-model="form.enabled" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="formLoading" @click="submitForm">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>


