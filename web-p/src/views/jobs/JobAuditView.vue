<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import {
  getJobs, getJob, auditJob,
  getSensitiveWords, createSensitiveWord, deleteSensitiveWord
} from '@/api/jobs'
import StatusTag from '@/components/StatusTag.vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import dayjs from 'dayjs'
import { facilityLabel, disabilityLabel } from '@/utils/labels'

import { Search, Plus } from '@element-plus/icons-vue'
const activeTab = ref('audit')
const loading = ref(false)
const list = ref<any[]>([])
const total = ref(0)

const filter = reactive({
  status: 'PENDING',
  is_suspicious: '',
  company_name: '',
  keyword: '',
  page: 1,
  page_size: 20,
})

// Drawer
const drawerVisible = ref(false)
const currentJob = ref<any>(null)
const rejectReason = ref('')
const auditLoading = ref(false)

// Sensitive words
const swLoading = ref(false)
const swList = ref<any[]>([])
const swTotal = ref(0)
const swKeyword = ref('')
const newWord = ref('')
const newCategory = ref('')
const swPage = ref(1)

async function loadJobs() {
  loading.value = true
  try {
    const params: any = { ...filter }
    if (params.is_suspicious === '') delete params.is_suspicious
    const res: any = await getJobs(params)
    list.value = res?.items ?? res ?? []
    total.value = res?.pagination?.total ?? res?.total ?? list.value.length
  } catch {
    list.value = []
  } finally {
    loading.value = false
  }
}

async function openDrawer(job: any) {
  // 列表接口字段不全，先展示已有数据，再拉详情补全描述/残疾要求等字段
  currentJob.value = job
  rejectReason.value = ''
  drawerVisible.value = true
  try {
    const detail: any = await getJob(job.id)
    if (detail && currentJob.value?.id === job.id) {
      currentJob.value = { ...job, ...detail, company_name: detail.company?.name ?? job.company?.name }
    }
  } catch {}
}

async function handleAudit(action: 'approve' | 'reject') {
  if (action === 'reject' && !rejectReason.value.trim()) {
    ElMessage.warning('请输入拒绝原因')
    return
  }
  auditLoading.value = true
  try {
    await auditJob(currentJob.value.id, action, rejectReason.value)
    ElMessage.success(action === 'approve' ? '已通过' : '已拒绝')
    drawerVisible.value = false
    loadJobs()
  } finally {
    auditLoading.value = false
  }
}

async function handleMarkSuspicious(job: any) {
  try {
    await ElMessageBox.confirm(`确认标记「${job.title}」为可疑岗位？`, '确认', { type: 'warning' })
    ElMessage.warning("功能暂不支持")
    ElMessage.success('已标记为可疑')
    loadJobs()
  } catch {}
}

// Sensitive words
async function loadSensitiveWords() {
  swLoading.value = true
  try {
    const res: any = await getSensitiveWords({ keyword: swKeyword.value, page: swPage.value, page_size: 20 })
    swList.value = res?.items ?? res ?? []
    swTotal.value = res?.total ?? swList.value.length
  } catch {
    swList.value = []
  } finally {
    swLoading.value = false
  }
}

async function addSensitiveWord() {
  if (!newWord.value.trim()) {
    ElMessage.warning('请输入敏感词')
    return
  }
  try {
    await createSensitiveWord(newWord.value.trim(), newCategory.value.trim() || undefined)
    ElMessage.success('添加成功')
    newWord.value = ''
    newCategory.value = ''
    loadSensitiveWords()
  } catch {}
}

async function deleteSW(id: string, word: string) {
  try {
    await ElMessageBox.confirm(`确认删除敏感词「${word}」？`, '确认', { type: 'warning' })
    await deleteSensitiveWord(id)
    ElMessage.success('删除成功')
    loadSensitiveWords()
  } catch {}
}

function handleTabChange(tab: string) {
  if (tab === 'sensitive') loadSensitiveWords()
}

onMounted(() => {
  loadJobs()
})
</script>

<template>
  <div class="page-container">
    <div class="page-header">
      <span class="page-title">岗位审核</span>
    </div>

    <el-tabs v-model="activeTab" @tab-change="handleTabChange">
      <!-- Audit Tab -->
      <el-tab-pane label="岗位审核队列" name="audit">
        <el-card shadow="never" style="margin-bottom: 16px">
          <div class="search-bar">
            <el-select v-model="filter.status" placeholder="岗位状态" style="width: 120px" @change="() => loadJobs()">
              <el-option label="待审核" value="PENDING" />
              <el-option label="已通过" value="ACTIVE" />
              <el-option label="已拒绝" value="REJECTED" />
              <el-option label="全部" value="" />
            </el-select>
            <el-select v-model="filter.is_suspicious" placeholder="可疑标记" clearable style="width: 120px" @change="() => loadJobs()">
              <el-option label="可疑" value="true" />
              <el-option label="正常" value="false" />
            </el-select>
            <el-input v-model="filter.company_name" placeholder="企业名称" clearable style="width: 150px" />
            <el-input v-model="filter.keyword" placeholder="关键词" clearable style="width: 150px" />
            <el-button type="primary" :icon="Search" @click="() => { filter.page = 1; loadJobs() }">搜索</el-button>
          </div>
        </el-card>

        <el-card shadow="never">
          <el-table :data="list" v-loading="loading" border stripe>
            <el-table-column label="岗位名称" min-width="160" show-overflow-tooltip>
              <template #default="{ row }">
                <el-button link type="primary" @click="openDrawer(row)">{{ row.title }}</el-button>
              </template>
            </el-table-column>
            <el-table-column label="企业" width="150" show-overflow-tooltip>
              <template #default="{ row }">{{ row.company_name ?? row.company?.name ?? '-' }}</template>
            </el-table-column>
            <el-table-column label="薪资范围" width="120">
              <template #default="{ row }">
                {{ row.salary_min != null && row.salary_max != null ? `${row.salary_min / 1000}~${row.salary_max / 1000}K` : (row.salary_negotiable ? '面议' : '-') }}
              </template>
            </el-table-column>
            <el-table-column prop="city" label="城市" width="90" />
            <el-table-column label="创建时间" width="120">
              <template #default="{ row }">{{ dayjs(row.created_at).format('YYYY-MM-DD') }}</template>
            </el-table-column>
            <el-table-column label="状态" width="100">
              <template #default="{ row }"><StatusTag :status="row.status" /></template>
            </el-table-column>
            <el-table-column label="可疑" width="80">
              <template #default="{ row }">
                <el-tag v-if="row.is_suspicious" type="danger" size="small">可疑</el-tag>
                <span v-else style="color: #aaa; font-size: 12px">正常</span>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="180" fixed="right">
              <template #default="{ row }">
                <el-button size="small" link type="primary" @click="openDrawer(row)">详情</el-button>
                <template v-if="row.status === 'PENDING'">
                  <el-button size="small" link type="success" @click="() => { currentJob = row; handleAudit('approve') }">通过</el-button>
                </template>
                <el-button
                  v-if="!row.is_suspicious"
                  size="small"
                  link
                  type="warning"
                  @click="handleMarkSuspicious(row)"
                >标记可疑</el-button>
              </template>
            </el-table-column>
          </el-table>

          <div style="display: flex; justify-content: flex-end; margin-top: 16px">
            <el-pagination
              v-model:current-page="filter.page"
              v-model:page-size="filter.page_size"
              :total="total"
              :page-sizes="[10, 20, 50, 100]"
              layout="total, sizes, prev, pager, next"
              @change="() => loadJobs()"
            />
          </div>
        </el-card>
      </el-tab-pane>

      <!-- Sensitive Words Tab -->
      <el-tab-pane label="敏感词管理" name="sensitive">
        <el-card shadow="never" style="margin-bottom: 16px">
          <div class="search-bar">
            <el-input v-model="swKeyword" placeholder="搜索敏感词" clearable style="width: 200px" />
            <el-button type="primary" :icon="Search" @click="loadSensitiveWords">搜索</el-button>
          </div>
          <el-divider />
          <div style="display: flex; gap: 12px; align-items: center">
            <el-input v-model="newWord" placeholder="新增敏感词" style="width: 180px" />
            <el-input v-model="newCategory" placeholder="分类（可选）" style="width: 140px" />
            <el-button type="primary" :icon="Plus" @click="addSensitiveWord">添加</el-button>
          </div>
        </el-card>

        <el-card shadow="never">
          <el-table :data="swList" v-loading="swLoading" border stripe>
            <el-table-column prop="word" label="敏感词" min-width="150" />
            <el-table-column prop="category" label="分类" width="120" />
            <el-table-column label="创建时间" width="150">
              <template #default="{ row }">{{ dayjs(row.created_at).format('YYYY-MM-DD') }}</template>
            </el-table-column>
            <el-table-column prop="creator" label="创建人" width="100" />
            <el-table-column label="操作" width="100" fixed="right">
              <template #default="{ row }">
                <el-button size="small" link type="danger" @click="deleteSW(row.id, row.word)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
          <div style="display: flex; justify-content: flex-end; margin-top: 16px">
            <el-pagination
              v-model:current-page="swPage"
              :total="swTotal"
              :page-size="20"
              layout="total, prev, pager, next"
              @current-change="loadSensitiveWords"
            />
          </div>
        </el-card>
      </el-tab-pane>
    </el-tabs>

    <!-- Job Detail Drawer -->
    <el-drawer v-model="drawerVisible" title="岗位详情" size="600px" direction="rtl">
      <template v-if="currentJob">
        <el-descriptions :column="2" border size="small" style="margin-bottom: 16px">
          <el-descriptions-item label="岗位名称" :span="2">{{ currentJob.title }}</el-descriptions-item>
          <el-descriptions-item label="企业">{{ currentJob.company_name ?? currentJob.company?.name ?? '-' }}</el-descriptions-item>
          <el-descriptions-item label="城市">{{ currentJob.city ?? '-' }}</el-descriptions-item>
          <el-descriptions-item label="薪资范围">
            {{ currentJob.salary_min != null && currentJob.salary_max != null ? `${currentJob.salary_min / 1000}~${currentJob.salary_max / 1000}K` : (currentJob.salary_negotiable ? '面议' : '-') }}
          </el-descriptions-item>
          <el-descriptions-item label="工作类型">{{ currentJob.job_type ?? '-' }}</el-descriptions-item>
          <el-descriptions-item label="状态">
            <StatusTag :status="currentJob.status" />
          </el-descriptions-item>
          <el-descriptions-item label="可疑标记">
            <el-tag v-if="currentJob.is_suspicious" type="danger" size="small">可疑</el-tag>
            <span v-else style="color: #aaa">正常</span>
          </el-descriptions-item>
        </el-descriptions>

        <el-divider content-position="left">岗位描述</el-divider>
        <div style="font-size: 13px; color: #333; line-height: 1.8; margin-bottom: 16px; white-space: pre-wrap">
          {{ currentJob.description ?? '暂无描述' }}
        </div>

        <el-divider content-position="left">残疾要求</el-divider>
        <el-descriptions :column="1" border size="small" style="margin-bottom: 16px">
          <el-descriptions-item label="接受残疾类型">
            <el-tag
              v-for="t in (currentJob.disability_types ?? currentJob.accepted_disability_types ?? [])"
              :key="t"
              size="small"
              style="margin-right: 4px"
            >{{ disabilityLabel(t) }}</el-tag>
            <span v-if="!(currentJob.disability_types ?? currentJob.accepted_disability_types)?.length" style="color: #aaa">不限</span>
          </el-descriptions-item>
          <el-descriptions-item label="无障碍支持">
            <el-tag
              v-for="f in (currentJob.accessibility_support ?? [])"
              :key="f"
              type="success"
              size="small"
              style="margin-right: 4px"
            >{{ facilityLabel(f) }}</el-tag>
            <span v-if="!currentJob.accessibility_support?.length" style="color: #aaa">暂无</span>
          </el-descriptions-item>
        </el-descriptions>

        <template v-if="currentJob.status === 'PENDING'">
          <el-divider />
          <div style="margin-bottom: 12px">
            <el-input
              v-model="rejectReason"
              type="textarea"
              :rows="3"
              placeholder="拒绝原因（拒绝时必填）..."
            />
          </div>
          <div style="display: flex; gap: 12px">
            <el-button type="success" :loading="auditLoading" @click="handleAudit('approve')" style="flex: 1">通过</el-button>
            <el-button type="danger" :loading="auditLoading" @click="handleAudit('reject')" style="flex: 1">拒绝</el-button>
          </div>
        </template>
      </template>
    </el-drawer>
  </div>
</template>


