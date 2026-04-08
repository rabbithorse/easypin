<template>
  <div class="page-container">
    <div class="page-header">
      <h1 class="page-title">岗位管理</h1>
      <el-button type="primary" @click="$router.push('/jobs/create')">
        <el-icon><Plus /></el-icon>发布新职位
      </el-button>
    </div>

    <el-tabs v-model="activeTab" @tab-change="handleTabChange" class="status-tabs">
      <el-tab-pane label="全部" name="" />
      <el-tab-pane label="招聘中" name="ACTIVE" />
      <el-tab-pane label="审核中" name="PENDING" />
      <el-tab-pane label="已关闭" name="CLOSED" />
    </el-tabs>

    <div v-loading="loading" class="table-card">
      <el-table
        :data="jobs"
        style="width: 100%;"
        :empty-text="' '"
        row-class-name="job-row"
      >
        <el-table-column label="职位名称" min-width="160">
          <template #default="{ row }">
            <span class="job-name" @click="$router.push(`/jobs/${row.id}/edit`)">
              {{ row.title }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="薪资范围" width="130">
          <template #default="{ row }">
            <span v-if="row.salary_negotiable" style="color: #888;">面议</span>
            <span v-else>{{ formatSalary(row.salary_min, row.salary_max) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="工作城市" width="120">
          <template #default="{ row }">
            <span v-if="row.remote_ok && !row.city" style="color: #409eff;">远程</span>
            <span v-else>{{ row.city || '--' }}{{ row.remote_ok ? ' (可远程)' : '' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="适合残障类型" min-width="180">
          <template #default="{ row }">
            <el-tag
              v-for="type in (row.disability_types || []).slice(0, 3)"
              :key="type"
              size="small"
              style="margin: 2px;"
            >
              {{ disabilityLabel(type) }}
            </el-tag>
            <span v-if="(row.disability_types || []).length === 0" style="color: #bbb;">不限</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <StatusBadge :status="row.status" />
          </template>
        </el-table-column>
        <el-table-column label="投递数" width="90">
          <template #default="{ row }">
            <span
              v-if="row.application_count > 0"
              class="app-count"
              @click="goToApplications(row)"
            >
              {{ row.application_count }}
            </span>
            <span v-else style="color: #bbb;">0</span>
          </template>
        </el-table-column>
        <el-table-column label="发布时间" width="120">
          <template #default="{ row }">
            {{ formatDate(row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="130" fixed="right">
          <template #default="{ row }">
            <el-button size="small" text type="primary" @click="$router.push(`/jobs/${row.id}/edit`)">
              编辑
            </el-button>
            <el-button
              v-if="row.status !== 'CLOSED'"
              size="small"
              text
              type="danger"
              @click="closeJob(row)"
            >
              关闭
            </el-button>
            <el-button
              v-else
              size="small"
              text
              type="success"
              @click="reOpenJob(row)"
            >
              重启
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- Empty state -->
      <div v-if="!loading && jobs.length === 0" class="empty-state">
        <el-empty description="暂无职位">
          <template #image>
            <div style="font-size: 64px;">📋</div>
          </template>
          <el-button type="primary" @click="$router.push('/jobs/create')">发布第一个职位</el-button>
        </el-empty>
      </div>

      <el-pagination
        v-if="total > pageSize"
        style="margin-top: 16px; display: flex; justify-content: flex-end;"
        v-model:current-page="currentPage"
        :page-size="pageSize"
        :total="total"
        layout="prev, pager, next, total"
        @current-change="loadJobs"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { jobsApi } from '@/api/jobs'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import StatusBadge from '@/components/StatusBadge.vue'
import dayjs from 'dayjs'

const router = useRouter()
const loading = ref(false)
const jobs = ref<any[]>([])
const activeTab = ref('')
const currentPage = ref(1)
const pageSize = ref(20)
const total = ref(0)

const disabilityTypes: Record<string, string> = {
  LIMB: '肢体',
  VISUAL: '视力',
  HEARING: '听力',
  SPEECH: '言语',
  INTELLECTUAL: '智力',
  MENTAL: '精神',
}

function disabilityLabel(type: string) {
  return disabilityTypes[type] || type
}

function formatSalary(min: number, max: number) {
  const fmt = (n: number) => n >= 1000 ? `${(n / 1000).toFixed(0)}k` : `${n}`
  if (!min && !max) return '面议'
  if (!max) return `${fmt(min)}以上`
  return `${fmt(min)}-${fmt(max)}`
}

function formatDate(date: string) {
  return date ? dayjs(date).format('MM-DD HH:mm') : '--'
}

async function loadJobs() {
  loading.value = true
  try {
    const params: any = { page: currentPage.value, page_size: pageSize.value }
    if (activeTab.value) params.status = activeTab.value
    const data: any = await jobsApi.list(params)
    jobs.value = data?.items || data?.list || []
    total.value = data?.pagination?.total ?? data?.total ?? jobs.value.length
  } catch {
    jobs.value = []
  } finally {
    loading.value = false
  }
}

function handleTabChange() {
  currentPage.value = 1
  loadJobs()
}

function goToApplications(job: any) {
  router.push(`/applications?job_id=${job.id}`)
}

async function closeJob(job: any) {
  try {
    await ElMessageBox.confirm(
      `确定要关闭职位「${job.title}」吗？关闭后候选人将无法投递此职位。`,
      '关闭职位',
      { type: 'warning', confirmButtonText: '关闭', cancelButtonText: '取消' }
    )
    await jobsApi.close(job.id)
    ElMessage.success('职位已关闭')
    loadJobs()
  } catch {
    // cancelled
  }
}

async function reOpenJob(job: any) {
  // Updating a job resets it to PENDING for re-review
  try {
    await ElMessageBox.confirm(
      `重新发布「${job.title}」将提交审核，审核通过后恢复招聘中状态。`,
      '重新发布职位',
      { type: 'info', confirmButtonText: '确认', cancelButtonText: '取消' }
    )
    await jobsApi.update(job.id, {
      title: job.title,
      salary_min: job.salary_min,
      salary_max: job.salary_max,
      salary_negotiable: job.salary_negotiable,
      city: job.city,
      remote_ok: job.remote_ok,
      description: job.description,
      education_required: job.education_required,
      experience_required: job.experience_required,
      skill_tags: job.skill_tags,
      disability_types: job.disability_types,
      disability_levels: job.disability_levels,
      accessibility_support: job.accessibility_support,
    })
    ElMessage.success('职位已提交重新审核')
    loadJobs()
  } catch {
    // cancelled or error
  }
}

onMounted(loadJobs)
</script>

<style scoped>
.status-tabs { margin-bottom: 0; }
:deep(.el-tabs__header) { margin-bottom: 0; }
.table-card {
  background: #fff;
  border-radius: 12px;
  padding: 0 20px 20px;
  box-shadow: 0 1px 6px rgba(0,0,0,0.06);
  margin-top: 0;
  border-top-left-radius: 0;
  border-top-right-radius: 0;
}
.job-name { color: #1a6cf7; cursor: pointer; font-weight: 500; }
.job-name:hover { text-decoration: underline; }
.app-count { color: #1a6cf7; cursor: pointer; font-weight: 600; }
.app-count:hover { text-decoration: underline; }
.empty-state { padding: 60px 0; text-align: center; }
:deep(.job-row) { cursor: default; }
</style>
