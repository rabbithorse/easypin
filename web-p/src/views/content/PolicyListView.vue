<script setup lang="ts">
import { ref, reactive, onMounted, onBeforeUnmount } from 'vue'
import {
  getArticles, getArticle, createArticle, updateArticle,
  deleteArticle
} from '@/api/content'
import StatusTag from '@/components/StatusTag.vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance } from 'element-plus'
import dayjs from 'dayjs'

import { Plus, Search } from '@element-plus/icons-vue'
const loading = ref(false)
const list = ref<any[]>([])
const total = ref(0)

const filter = reactive({
  type: '',
  status: '',
  tag: '',
  page: 1,
  page_size: 20,
})

// Edit dialog
const dialogVisible = ref(false)
const isEdit = ref(false)
const editId = ref('')
const formRef = ref<FormInstance>()
const form = reactive({
  title: '',
  type: 'POLICY',
  content: '',
  summary: '',
  tags: [] as string[],
  status: 'DRAFT',
})
const formLoading = ref(false)
const tagInput = ref('')

// Editor
let editorInstance: any = null
const editorRef = ref<any>(null)
const toolbarRef = ref<any>(null)

async function loadData() {
  loading.value = true
  try {
    const res: any = await getArticles(filter)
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
  Object.assign(form, { title: '', type: 'POLICY', content: '', summary: '', tags: [], status: 'DRAFT' })
  dialogVisible.value = true
}

async function openEdit(row: any) {
  isEdit.value = true
  editId.value = row.id
  loading.value = true
  try {
    const data: any = await getArticle(row.id)
    Object.assign(form, {
      title: data.title,
      type: data.type,
      content: data.content,
      summary: data.summary ?? '',
      tags: data.tags ?? [],
      status: data.status,
    })
    dialogVisible.value = true
  } finally {
    loading.value = false
  }
}

async function submitForm() {
  if (!form.title.trim()) {
    ElMessage.warning('请输入标题')
    return
  }
  formLoading.value = true
  try {
    if (isEdit.value) {
      await updateArticle(editId.value, form)
      ElMessage.success('更新成功')
    } else {
      await createArticle(form)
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
    await ElMessageBox.confirm(`确认删除「${row.title}」？`, '确认', { type: 'warning' })
    await deleteArticle(row.id)
    ElMessage.success('删除成功')
    loadData()
  } catch {}
}

async function togglePublish(row: any) {
  try {
    const newStatus = row.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED'
    await updateArticle(row.id, { status: newStatus })
    ElMessage.success(newStatus === 'PUBLISHED' ? '已发布' : '已下线')
    loadData()
  } catch {}
}

function addTag() {
  if (tagInput.value.trim() && !form.tags.includes(tagInput.value.trim())) {
    form.tags.push(tagInput.value.trim())
    tagInput.value = ''
  }
}

function removeTag(tag: string) {
  form.tags = form.tags.filter(t => t !== tag)
}

const typeMap: Record<string, string> = {
  POLICY: '政策',
  COURSE: '课程',
  NEWS: '资讯',
}

onMounted(loadData)
</script>

<template>
  <div class="page-container">
    <div class="page-header">
      <span class="page-title">政策/课程管理</span>
      <el-button type="primary" :icon="Plus" @click="openCreate">新增文章</el-button>
    </div>

    <el-card shadow="never" style="margin-bottom: 16px">
      <div class="search-bar">
        <el-select v-model="filter.type" placeholder="类型" clearable style="width: 100px">
          <el-option label="政策" value="POLICY" />
          <el-option label="课程" value="COURSE" />
          <el-option label="资讯" value="NEWS" />
        </el-select>
        <el-select v-model="filter.status" placeholder="状态" clearable style="width: 100px">
          <el-option label="草稿" value="DRAFT" />
          <el-option label="已发布" value="PUBLISHED" />
        </el-select>
        <el-input v-model="filter.tag" placeholder="标签搜索" clearable style="width: 140px" />
        <el-button type="primary" :icon="Search" @click="() => { filter.page = 1; loadData() }">搜索</el-button>
        <el-button @click="() => { filter.type = ''; filter.status = ''; filter.tag = ''; filter.page = 1; loadData() }">重置</el-button>
      </div>
    </el-card>

    <el-card shadow="never">
      <el-table :data="list" v-loading="loading" border stripe>
        <el-table-column prop="title" label="标题" min-width="200" show-overflow-tooltip />
        <el-table-column label="类型" width="90">
          <template #default="{ row }">
            <el-tag size="small">{{ typeMap[row.type] ?? row.type }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }"><StatusTag :status="row.status" /></template>
        </el-table-column>
        <el-table-column label="标签" width="160">
          <template #default="{ row }">
            <el-tag v-for="t in (row.tags ?? []).slice(0, 2)" :key="t" size="small" type="info" style="margin: 2px">{{ t }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="view_count" label="浏览量" width="80" />
        <el-table-column label="更新时间" width="150">
          <template #default="{ row }">{{ dayjs(row.updated_at ?? row.created_at).format('YYYY-MM-DD HH:mm') }}</template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button size="small" link type="primary" @click="openEdit(row)">编辑</el-button>
            <el-button
              size="small"
              link
              :type="row.status === 'PUBLISHED' ? 'warning' : 'success'"
              @click="togglePublish(row)"
            >{{ row.status === 'PUBLISHED' ? '下线' : '发布' }}</el-button>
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
      :title="isEdit ? '编辑文章' : '新增文章'"
      width="800px"
      top="5vh"
    >
      <el-form :model="form" label-width="80px">
        <el-row :gutter="16">
          <el-col :span="16">
            <el-form-item label="标题" required>
              <el-input v-model="form.title" placeholder="请输入文章标题" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="类型">
              <el-select v-model="form.type" style="width: 100%">
                <el-option label="政策" value="POLICY" />
                <el-option label="课程" value="COURSE" />
                <el-option label="资讯" value="NEWS" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item label="摘要">
          <el-input v-model="form.summary" type="textarea" :rows="2" placeholder="文章摘要..." />
        </el-form-item>

        <el-form-item label="标签">
          <div style="display: flex; flex-wrap: wrap; gap: 6px; align-items: center">
            <el-tag
              v-for="tag in form.tags"
              :key="tag"
              closable
              @close="removeTag(tag)"
            >{{ tag }}</el-tag>
            <div style="display: flex; gap: 6px">
              <el-input v-model="tagInput" placeholder="添加标签" style="width: 120px" size="small" @keyup.enter="addTag" />
              <el-button size="small" @click="addTag">添加</el-button>
            </div>
          </div>
        </el-form-item>

        <el-form-item label="内容">
          <el-input
            v-model="form.content"
            type="textarea"
            :rows="12"
            placeholder="请输入文章内容（支持 HTML）..."
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button :loading="formLoading" @click="() => { form.status = 'DRAFT'; submitForm() }">保存草稿</el-button>
        <el-button type="primary" :loading="formLoading" @click="() => { form.status = 'PUBLISHED'; submitForm() }">发布</el-button>
      </template>
    </el-dialog>
  </div>
</template>


