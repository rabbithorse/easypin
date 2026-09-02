<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { getFaqs, createFaq, updateFaq, deleteFaq } from '@/api/content'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance } from 'element-plus'

import { Plus, Search } from '@element-plus/icons-vue'
const loading = ref(false)
const list = ref<any[]>([])
const total = ref(0)

const filter = reactive({
  target_audience: '',
  category: '',
  keyword: '',
  page: 1,
  page_size: 20,
})

// Edit dialog
const dialogVisible = ref(false)
const isEdit = ref(false)
const editId = ref('')
const formRef = ref<FormInstance>()
const form = reactive({
  question: '',
  answer: '',
  category: '',
  target_audience: 'ALL',
  sort_order: 0,
})
const formLoading = ref(false)

const audienceMap: Record<string, string> = {
  C: '求职者',
  B: '企业',
  ALL: '全部',
}

const rules = {
  question: [{ required: true, message: '请输入问题', trigger: 'blur' }],
  answer: [{ required: true, message: '请输入答案', trigger: 'blur' }],
}

async function loadData() {
  loading.value = true
  try {
    const res: any = await getFaqs(filter)
    list.value = res?.items ?? res ?? []
    total.value = res?.total ?? list.value.length
  } catch {
    list.value = []
  } finally {
    loading.value = false
  }
}

function openCreate() {
  isEdit.value = false
  editId.value = ''
  Object.assign(form, { question: '', answer: '', category: '', target_audience: 'ALL', sort_order: 0 })
  dialogVisible.value = true
}

function openEdit(row: any) {
  isEdit.value = true
  editId.value = row.id
  Object.assign(form, {
    question: row.question,
    answer: row.answer,
    category: row.category ?? '',
    target_audience: row.target_audience ?? 'ALL',
    sort_order: row.sort_order ?? 0,
  })
  dialogVisible.value = true
}

async function submitForm() {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  formLoading.value = true
  try {
    if (isEdit.value) {
      await updateFaq(editId.value, form)
      ElMessage.success('更新成功')
    } else {
      await createFaq(form)
      ElMessage.success('创建成功')
    }
    dialogVisible.value = false
    loadData()
  } finally {
    formLoading.value = false
  }
}

async function handleDelete(row: any) {
  try {
    await ElMessageBox.confirm(`确认删除该FAQ？`, '确认', { type: 'warning' })
    await deleteFaq(row.id)
    ElMessage.success('删除成功')
    loadData()
  } catch {}
}

onMounted(loadData)
</script>

<template>
  <div class="page-container">
    <div class="page-header">
      <span class="page-title">常见问题管理</span>
      <el-button type="primary" :icon="Plus" @click="openCreate">新增FAQ</el-button>
    </div>

    <el-card shadow="never" style="margin-bottom: 16px">
      <div class="search-bar">
        <el-select v-model="filter.target_audience" placeholder="受众" clearable style="width: 100px">
          <el-option label="求职者" value="C" />
          <el-option label="企业" value="B" />
          <el-option label="全部" value="ALL" />
        </el-select>
        <el-input v-model="filter.category" placeholder="分类" clearable style="width: 130px" />
        <el-input v-model="filter.keyword" placeholder="关键词搜索" clearable style="width: 160px" />
        <el-button type="primary" :icon="Search" @click="() => { filter.page = 1; loadData() }">搜索</el-button>
        <el-button @click="() => { filter.target_audience = ''; filter.category = ''; filter.keyword = ''; filter.page = 1; loadData() }">重置</el-button>
      </div>
    </el-card>

    <el-card shadow="never">
      <el-table :data="list" v-loading="loading" border stripe>
        <el-table-column type="index" label="#" width="55" />
        <el-table-column prop="question" label="问题" min-width="200" show-overflow-tooltip />
        <el-table-column prop="answer" label="答案" min-width="200" show-overflow-tooltip />
        <el-table-column prop="category" label="分类" width="120" show-overflow-tooltip />
        <el-table-column label="受众" width="90">
          <template #default="{ row }">
            <el-tag size="small" type="info">{{ audienceMap[row.target_audience] ?? row.target_audience }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="sort_order" label="排序" width="70" />
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-button size="small" link type="primary" @click="openEdit(row)">编辑</el-button>
            <el-button size="small" link type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div style="display: flex; justify-content: flex-end; margin-top: 16px">
        <el-pagination
          v-model:current-page="filter.page"
          v-model:page-size="filter.page_size"
          :total="total"
          layout="total, sizes, prev, pager, next"
          @change="() => loadData()"
        />
      </div>
    </el-card>

    <!-- Edit Dialog -->
    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑FAQ' : '新增FAQ'"
      width="600px"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="80px">
        <el-form-item label="问题" prop="question" required>
          <el-input v-model="form.question" placeholder="常见问题..." />
        </el-form-item>
        <el-form-item label="答案" prop="answer" required>
          <el-input v-model="form.answer" type="textarea" :rows="6" placeholder="答案内容..." />
        </el-form-item>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="分类">
              <el-input v-model="form.category" placeholder="如：注册认证" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="受众">
              <el-select v-model="form.target_audience" style="width: 100%">
                <el-option label="全部" value="ALL" />
                <el-option label="求职者" value="C" />
                <el-option label="企业" value="B" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="排序序号">
          <el-input-number v-model="form.sort_order" :min="0" :max="9999" />
          <span style="margin-left: 8px; color: #aaa; font-size: 12px">数字越小越靠前</span>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="formLoading" @click="submitForm">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>


