<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { getDataDicts, createDataDict, updateDataDict, deleteDataDict } from '@/api/system'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance } from 'element-plus'

import { Plus } from '@element-plus/icons-vue'

const loading = ref(false)
const dicts = ref<any[]>([])
const selectedDict = ref<any>(null)

const dictDialogVisible = ref(false)
const isDictEdit = ref(false)
const dictForm = reactive({ code: '', name: '', description: '' })
const dictLoading = ref(false)

const itemDialogVisible = ref(false)
const isItemEdit = ref(false)
const editItemIndex = ref(-1)
const itemFormRef = ref<FormInstance>()
const itemForm = reactive({ value: '', label: '', sort_order: 0, description: '' })
const itemLoading = ref(false)

const itemRules = {
  value: [{ required: true, message: '请输入字典值' }],
  label: [{ required: true, message: '请输入显示标签' }],
}

async function loadDicts() {
  loading.value = true
  try {
    const res: any = await getDataDicts()
    dicts.value = res?.items ?? res ?? []
    if (selectedDict.value) {
      const updated = dicts.value.find((d: any) => d.id === selectedDict.value.id)
      selectedDict.value = updated ?? null
    }
  } catch {
    dicts.value = []
  } finally {
    loading.value = false
  }
}

function selectDict(d: any) {
  selectedDict.value = d
}

function openCreateDict() {
  isDictEdit.value = false
  Object.assign(dictForm, { code: '', name: '', description: '' })
  dictDialogVisible.value = true
}

function openEditDict(d: any) {
  isDictEdit.value = true
  Object.assign(dictForm, { code: d.code, name: d.name, description: d.description ?? '' })
  dictDialogVisible.value = true
}

async function submitDict() {
  if (!dictForm.code.trim() || !dictForm.name.trim()) {
    ElMessage.warning('请填写字典码和名称')
    return
  }
  dictLoading.value = true
  try {
    if (isDictEdit.value) {
      await updateDataDict(selectedDict.value.id, { ...selectedDict.value, ...dictForm })
      ElMessage.success('更新成功')
    } else {
      await createDataDict({ ...dictForm, items: [] })
      ElMessage.success('创建成功')
    }
    dictDialogVisible.value = false
    await loadDicts()
  } finally {
    dictLoading.value = false
  }
}

async function handleDeleteDict(d: any) {
  try {
    await ElMessageBox.confirm(`确认删除字典「${d.name}」？`, '确认', { type: 'warning' })
    await deleteDataDict(d.id)
    ElMessage.success('删除成功')
    if (selectedDict.value?.id === d.id) selectedDict.value = null
    loadDicts()
  } catch {}
}

function openAddItem() {
  isItemEdit.value = false
  editItemIndex.value = -1
  Object.assign(itemForm, { value: '', label: '', sort_order: 0, description: '' })
  itemDialogVisible.value = true
}

function openEditItem(item: any, idx: number) {
  isItemEdit.value = true
  editItemIndex.value = idx
  Object.assign(itemForm, { value: item.value, label: item.label, sort_order: item.sort_order ?? 0, description: item.description ?? '' })
  itemDialogVisible.value = true
}

async function submitItem() {
  if (!itemFormRef.value) return
  const valid = await itemFormRef.value.validate().catch(() => false)
  if (!valid) return
  itemLoading.value = true
  try {
    const newItems = JSON.parse(JSON.stringify(selectedDict.value.items ?? []))
    if (isItemEdit.value) {
      newItems[editItemIndex.value] = { ...itemForm }
    } else {
      newItems.push({ ...itemForm })
    }
    await updateDataDict(selectedDict.value.id, { ...selectedDict.value, items: newItems })
    ElMessage.success(isItemEdit.value ? '更新成功' : '添加成功')
    itemDialogVisible.value = false
    await loadDicts()
  } finally {
    itemLoading.value = false
  }
}

async function handleDeleteItem(idx: number, label: string) {
  try {
    await ElMessageBox.confirm(`确认删除字典项「${label}」？`, '确认', { type: 'warning' })
    const newItems = (selectedDict.value.items ?? []).filter((_: any, i: number) => i !== idx)
    await updateDataDict(selectedDict.value.id, { ...selectedDict.value, items: newItems })
    ElMessage.success('删除成功')
    loadDicts()
  } catch {}
}

onMounted(loadDicts)
</script>

<template>
  <div class="page-container">
    <div class="page-header">
      <span class="page-title">数据字典</span>
      <el-button type="primary" :icon="Plus" @click="openCreateDict">新增字典</el-button>
    </div>

    <el-row :gutter="16">
      <el-col :span="7">
        <el-card shadow="never" v-loading="loading">
          <template #header><span style="font-weight: 600">字典分类</span></template>
          <div
            v-for="d in dicts"
            :key="d.id"
            :class="['dict-item', { active: selectedDict?.id === d.id }]"
            @click="selectDict(d)"
          >
            <div style="flex: 1; min-width: 0">
              <div style="font-weight: 500; font-size: 13px">{{ d.name }}</div>
              <div style="font-size: 11px; color: #aaa; font-family: monospace">{{ d.code }}</div>
            </div>
            <el-button size="small" link type="primary" @click.stop="openEditDict(d)">编辑</el-button>
            <el-button size="small" link type="danger" @click.stop="handleDeleteDict(d)">删除</el-button>
          </div>
          <el-empty v-if="!dicts.length" description="暂无字典" :image-size="40" />
        </el-card>
      </el-col>

      <el-col :span="17">
        <el-card shadow="never">
          <template #header>
            <div style="display: flex; justify-content: space-between; align-items: center">
              <span style="font-weight: 600">{{ selectedDict ? `「${selectedDict.name}」字典项` : '请选择字典' }}</span>
              <el-button v-if="selectedDict" type="primary" size="small" :icon="Plus" @click="openAddItem">添加字典项</el-button>
            </div>
          </template>
          <div v-if="selectedDict">
            <el-table :data="selectedDict.items ?? []" border stripe>
              <el-table-column type="index" label="#" width="55" />
              <el-table-column prop="value" label="字典值" width="160" />
              <el-table-column prop="label" label="显示标签" width="160" />
              <el-table-column prop="sort_order" label="排序" width="80" />
              <el-table-column prop="description" label="说明" min-width="150" show-overflow-tooltip />
              <el-table-column label="操作" width="120" fixed="right">
                <template #default="{ row, $index }">
                  <el-button size="small" link type="primary" @click="openEditItem(row, $index)">编辑</el-button>
                  <el-button size="small" link type="danger" @click="handleDeleteItem($index, row.label)">删除</el-button>
                </template>
              </el-table-column>
            </el-table>
          </div>
          <el-empty v-else description="请在左侧选择字典分类" :image-size="60" />
        </el-card>
      </el-col>
    </el-row>

    <el-dialog v-model="dictDialogVisible" :title="isDictEdit ? '编辑字典' : '新增字典'" width="400px">
      <el-form :model="dictForm" label-width="90px">
        <el-form-item label="字典码" required>
          <el-input v-model="dictForm.code" placeholder="如：disability_type" :disabled="isDictEdit" />
        </el-form-item>
        <el-form-item label="名称" required>
          <el-input v-model="dictForm.name" placeholder="如：残疾类型" />
        </el-form-item>
        <el-form-item label="说明">
          <el-input v-model="dictForm.description" placeholder="可选" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dictDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="dictLoading" @click="submitDict">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="itemDialogVisible" :title="isItemEdit ? '编辑字典项' : '新增字典项'" width="400px">
      <el-form ref="itemFormRef" :model="itemForm" :rules="itemRules" label-width="90px">
        <el-form-item label="字典值" prop="value">
          <el-input v-model="itemForm.value" placeholder="如：VISUAL" />
        </el-form-item>
        <el-form-item label="显示标签" prop="label">
          <el-input v-model="itemForm.label" placeholder="如：视力残疾" />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="itemForm.sort_order" :min="0" :max="9999" />
        </el-form-item>
        <el-form-item label="说明">
          <el-input v-model="itemForm.description" placeholder="可选" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="itemDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="itemLoading" @click="submitItem">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.dict-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.2s;
  margin-bottom: 4px;
}
.dict-item:hover { background: #f5f7fa; }
.dict-item.active { background: #ecf5ff; }
</style>
