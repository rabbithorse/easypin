<template>
  <div class="page-container">
    <div class="page-header">
      <h1 class="page-title">简历管理</h1>
      <div style="display:flex; gap:8px; align-items:center;">
        <el-button v-if="selectedIds.length > 0" plain @click="bulkSetLabel">批量标记</el-button>
        <span v-if="selectedIds.length > 0" style="font-size:13px;color:#888;">已选 {{ selectedIds.length }} 项</span>
        <div class="view-toggle">
          <el-button :type="viewMode==='card'?'primary':''" size="small" @click="viewMode='card'">
            <el-icon><Grid /></el-icon>
          </el-button>
          <el-button :type="viewMode==='list'?'primary':''" size="small" @click="viewMode='list'">
            <el-icon><List /></el-icon>
          </el-button>
        </div>
      </div>
    </div>

    <div class="main-layout">
      <!-- Filter Sidebar -->
      <div class="filter-sidebar">
        <div class="filter-title">筛选条件</div>

        <div class="filter-section">
          <div class="filter-label">搜索候选人</div>
          <el-input
            v-model="filters.keyword"
            placeholder="姓名、技能关键词"
            clearable
            @input="debouncedLoad"
          >
            <template #prefix><el-icon><Search /></el-icon></template>
          </el-input>
        </div>

        <div class="filter-section">
          <div class="filter-label">投递职位</div>
          <el-select v-model="filters.job_id" placeholder="全部职位" clearable style="width:100%;" @change="loadApplications">
            <el-option v-for="job in myJobs" :key="job.id" :label="job.title" :value="job.id" />
          </el-select>
        </div>

        <div class="filter-section">
          <div class="filter-label">申请状态</div>
          <div class="checkbox-group">
            <el-checkbox-group v-model="filters.statuses" @change="loadApplications">
              <el-checkbox
                v-for="s in statusOptions"
                :key="s.value"
                :label="s.value"
              >
                {{ s.label }}
              </el-checkbox>
            </el-checkbox-group>
          </div>
        </div>

        <div class="filter-section">
          <div class="filter-label">学历要求</div>
          <el-select v-model="filters.education" placeholder="不限" clearable style="width:100%;" @change="loadApplications">
            <el-option label="不限" value="" />
            <el-option label="高中/中专" value="HIGH_SCHOOL" />
            <el-option label="大专" value="COLLEGE" />
            <el-option label="本科" value="BACHELOR" />
            <el-option label="研究生+" value="MASTER" />
          </el-select>
        </div>

        <div class="filter-section">
          <div class="filter-label">投递时间</div>
          <el-date-picker
            v-model="filters.date_range"
            type="daterange"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            size="small"
            style="width:100%;"
            @change="loadApplications"
          />
        </div>

        <div class="filter-section">
          <div class="filter-label">排序方式</div>
          <el-select v-model="filters.sort" style="width:100%;" @change="loadApplications">
            <el-option label="投递时间（最新）" value="created_at_desc" />
            <el-option label="匹配度（最高）" value="match_score_desc" />
            <el-option label="学历（最高）" value="education_desc" />
          </el-select>
        </div>

        <el-button @click="resetFilters" style="width:100%; margin-top:8px;" plain>重置筛选</el-button>
      </div>

      <!-- Applications Area -->
      <div class="apps-area" v-loading="loading">
        <!-- Stats bar -->
        <div class="stats-bar">
          <span>共 <b>{{ total }}</b> 份简历</span>
          <span v-if="filters.statuses.length > 0" style="color:#888; font-size:13px;">
            | 已筛选 {{ filters.statuses.length }} 个状态
          </span>
        </div>

        <!-- Card View -->
        <div v-if="viewMode === 'card'" class="card-grid">
          <div
            v-for="app in applications"
            :key="app.id"
            class="app-card"
            :class="{ selected: selectedIds.includes(app.id) }"
          >
            <div class="card-header">
              <el-checkbox
                :model-value="selectedIds.includes(app.id)"
                @click.stop="toggleSelect(app.id)"
                style="margin-right: 8px; flex-shrink: 0;"
              />
              <div class="candidate-info" style="flex: 1; min-width: 0;">
                <div class="candidate-name">{{ maskName(app.user?.name) }}</div>
                <div class="candidate-meta">
                  <span>{{ app.user?.gender === 'M' ? '男' : app.user?.gender === 'F' ? '女' : '' }}</span>
                  <span v-if="app.user?.age"> · {{ app.user.age }}岁</span>
                  <span v-if="app.user?.education"> · {{ eduLabel(app.user.education) }}</span>
                </div>
              </div>
              <StatusBadge :status="app.status" />
            </div>

            <div class="disability-tags" v-if="app.user?.disability_types?.length">
              <el-tag
                v-for="t in app.user.disability_types"
                :key="t"
                size="small"
                type="warning"
                style="margin: 2px;"
              >
                {{ disabilityLabel(t) }}{{ app.user.disability_level ? ` ${app.user.disability_level}级` : '' }}
              </el-tag>
            </div>

            <div class="app-job">
              投递：<b>{{ app.job?.title || '未知职位' }}</b>
              <span style="float:right; color:#bbb; font-size:12px;">{{ formatDate(app.created_at) }}</span>
            </div>

            <div class="match-tags">
              <el-tag v-if="app.match_tags?.education" size="small" type="success">学历匹配</el-tag>
              <el-tag v-if="app.match_tags?.skills" size="small" type="success">技能匹配</el-tag>
              <el-tag v-if="app.match_tags?.experience" size="small" type="success">有相关经验</el-tag>
              <span v-if="app.match_score" class="match-score">{{ app.match_score }}%</span>
            </div>

            <div class="card-actions">
              <el-button size="small" @click="viewResume(app)">查看简历</el-button>
              <el-button size="small" type="primary" @click="startChat(app)">发起沟通</el-button>
              <el-button size="small" type="warning" @click="inviteInterview(app)">邀约面试</el-button>
              <el-button size="small" type="danger" plain @click="markUnsuitable(app)">不合适</el-button>
            </div>

            <div class="status-change">
              <el-select
                :model-value="app.status"
                size="small"
                style="width: 110px;"
                @change="(val: string) => changeStatus(app, val)"
              >
                <el-option v-for="s in statusOptions" :key="s.value" :label="s.label" :value="s.value" />
              </el-select>
            </div>
          </div>

          <div v-if="applications.length === 0" style="grid-column: 1/-1; text-align:center; padding: 60px 0;">
            <el-empty description="暂无简历投递" :image-size="100">
              <el-button type="primary" @click="$router.push('/jobs')">去发布职位</el-button>
            </el-empty>
          </div>
        </div>

        <!-- List View -->
        <el-table
          v-else
          :data="applications"
          style="width: 100%;"
          @selection-change="(rows: any[]) => selectedIds = rows.map(r => r.id)"
        >
          <el-table-column type="selection" width="50" />
          <el-table-column label="候选人" min-width="120">
            <template #default="{ row }">
              <div>{{ maskName(row.candidate?.name) }}</div>
              <div style="font-size:12px; color:#888;">{{ row.candidate?.gender === 'M' ? '男' : '女' }} · {{ row.candidate?.age }}岁</div>
            </template>
          </el-table-column>
          <el-table-column label="残障信息" width="140">
            <template #default="{ row }">
              <el-tag v-for="t in (row.candidate?.disability_types || []).slice(0,2)" :key="t" size="small" type="warning" style="margin:2px;">
                {{ disabilityLabel(t) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="学历" width="90">
            <template #default="{ row }">{{ eduLabel(row.candidate?.education) }}</template>
          </el-table-column>
          <el-table-column label="投递职位" min-width="140">
            <template #default="{ row }">{{ row.job?.title }}</template>
          </el-table-column>
          <el-table-column label="投递时间" width="120">
            <template #default="{ row }">{{ formatDate(row.created_at) }}</template>
          </el-table-column>
          <el-table-column label="状态" width="120">
            <template #default="{ row }">
              <el-select :model-value="row.status" size="small" @change="(val: string) => changeStatus(row, val)">
                <el-option v-for="s in statusOptions" :key="s.value" :label="s.label" :value="s.value" />
              </el-select>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="200" fixed="right">
            <template #default="{ row }">
              <el-button size="small" text type="primary" @click="viewResume(row)">查看</el-button>
              <el-button size="small" text @click="startChat(row)">沟通</el-button>
              <el-button size="small" text type="warning" @click="inviteInterview(row)">面试</el-button>
            </template>
          </el-table-column>
        </el-table>

        <el-pagination
          v-if="total > pageSize"
          style="margin-top: 16px; display: flex; justify-content: flex-end;"
          v-model:current-page="currentPage"
          :page-size="pageSize"
          :total="total"
          layout="prev, pager, next, total"
          @current-change="loadApplications"
        />
      </div>
    </div>

    <!-- Resume Drawer -->
    <el-drawer v-model="resumeDrawerVisible" :title="`${maskName(currentApp?.user?.name)} 的简历`" size="640px" direction="rtl">
      <div v-if="currentApp && resumeDetail" class="resume-content">
        <!-- Basic Info -->
        <div class="resume-section">
          <div class="resume-section-title">基本信息</div>
          <div class="resume-basic">
            <div class="resume-field"><span class="field-label">姓名</span><span>{{ maskName(resumeDetail.name) }}</span></div>
            <div class="resume-field"><span class="field-label">性别</span><span>{{ resumeDetail.gender === 'M' ? '男' : resumeDetail.gender === 'F' ? '女' : '--' }}</span></div>
            <div class="resume-field"><span class="field-label">年龄</span><span>{{ resumeDetail.age ? `${resumeDetail.age}岁` : '--' }}</span></div>
            <div class="resume-field">
              <span class="field-label">联系方式</span>
              <span v-if="resumeDetail.phone">{{ resumeDetail.phone }}</span>
              <span v-else class="hidden-tip">查看完整联系方式需先发起沟通</span>
            </div>
          </div>
        </div>

        <!-- Disability Info -->
        <div class="resume-section">
          <div class="resume-section-title">残障信息</div>
          <div style="display:flex; flex-wrap:wrap; gap:8px;">
            <el-tag v-for="t in (resumeDetail.disability_types || [])" :key="t" type="warning" size="large">
              {{ disabilityLabel(t) }}
              <span v-if="resumeDetail.disability_level"> · {{ resumeDetail.disability_level }}级</span>
            </el-tag>
          </div>
          <div v-if="resumeDetail.accessibility_needs" class="accessibility-needs">
            <el-icon><InfoFilled /></el-icon> {{ resumeDetail.accessibility_needs }}
          </div>
        </div>

        <!-- Summary -->
        <div class="resume-section" v-if="resumeDetail.summary">
          <div class="resume-section-title">个人简介</div>
          <p style="font-size:14px; color:#555; line-height:1.7;">{{ resumeDetail.summary }}</p>
        </div>

        <!-- Work Experience -->
        <div class="resume-section" v-if="resumeDetail.work_experiences?.length">
          <div class="resume-section-title">工作经历</div>
          <div class="timeline">
            <div v-for="(exp, i) in resumeDetail.work_experiences" :key="i" class="timeline-item">
              <div class="timeline-dot" />
              <div class="timeline-content">
                <div class="exp-title">{{ exp.company }} · {{ exp.position }}</div>
                <div class="exp-date">{{ exp.start_date }} - {{ exp.end_date || '至今' }}</div>
                <div class="exp-desc">{{ exp.description }}</div>
              </div>
            </div>
          </div>
        </div>

        <!-- Education -->
        <div class="resume-section" v-if="resumeDetail.education_records?.length">
          <div class="resume-section-title">教育经历</div>
          <div v-for="(edu, i) in resumeDetail.education_records" :key="i" class="edu-item">
            <div class="edu-school">{{ edu.school }} · {{ edu.major }}</div>
            <div class="edu-degree">{{ eduLabel(edu.degree) }} | {{ edu.start_year }}-{{ edu.end_year || '至今' }}</div>
          </div>
        </div>

        <!-- Skills -->
        <div class="resume-section" v-if="resumeDetail.skills?.length">
          <div class="resume-section-title">技能证书</div>
          <div>
            <el-tag v-for="s in resumeDetail.skills" :key="s" style="margin:4px;">{{ s }}</el-tag>
          </div>
        </div>

        <!-- Self Description -->
        <div class="resume-section" v-if="resumeDetail.self_description">
          <div class="resume-section-title">自我评价</div>
          <p style="font-size:14px; color:#555; line-height:1.7;">{{ resumeDetail.self_description }}</p>
        </div>
      </div>
      <div v-else-if="resumeLoading" style="padding:40px; text-align:center;">
        <el-icon class="is-loading" style="font-size:32px;"><Loading /></el-icon>
        <div style="margin-top:12px; color:#888;">加载中...</div>
      </div>

      <template #footer>
        <div style="display:flex; gap:8px; justify-content:flex-end;">
          <el-button @click="markUnsuitable(currentApp!)">不合适</el-button>
          <el-button type="warning" @click="inviteInterview(currentApp!)">邀约面试</el-button>
          <el-button type="primary" @click="startChat(currentApp!)">发起沟通</el-button>
        </div>
      </template>
    </el-drawer>

    <!-- Interview Dialog -->
    <el-dialog v-model="interviewDialogVisible" title="邀约面试" width="560px">
      <el-form :model="interviewForm" label-width="120px">
        <el-form-item label="面试类型">
          <el-radio-group v-model="interviewForm.type">
            <el-radio value="ONSITE">现场面试</el-radio>
            <el-radio value="VIDEO">视频面试</el-radio>
            <el-radio value="PHONE">电话面试</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="面试时间">
          <el-date-picker
            v-model="interviewForm.scheduled_at"
            type="datetime"
            placeholder="选择面试时间"
            style="width:100%;"
            :disabled-date="(d: Date) => d < new Date()"
          />
        </el-form-item>
        <el-form-item v-if="interviewForm.type === 'ONSITE'" label="面试地点">
          <el-input v-model="interviewForm.location" placeholder="详细地址" />
        </el-form-item>
        <el-form-item v-if="interviewForm.type === 'VIDEO'" label="会议链接">
          <el-input v-model="interviewForm.meeting_link" placeholder="Zoom/腾讯会议链接" />
        </el-form-item>
        <el-form-item label="无障碍安排">
          <el-input
            v-model="interviewForm.accessibility_note"
            type="textarea"
            :rows="2"
            placeholder="如：是否需要手语翻译、无障碍停车位等"
          />
        </el-form-item>
        <el-form-item label="给候选人留言">
          <el-input v-model="interviewForm.note" type="textarea" :rows="3" placeholder="面试注意事项等..." />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="interviewDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="sendInterview" :loading="interviewSending">发送邀约</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { applicationsApi } from '@/api/applications'
import { conversationsApi } from '@/api/conversations'
import { jobsApi } from '@/api/jobs'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import StatusBadge from '@/components/StatusBadge.vue'
import dayjs from 'dayjs'

const route = useRoute()
const router = useRouter()

const loading = ref(false)
const resumeLoading = ref(false)
const interviewSending = ref(false)
const applications = ref<any[]>([])
const total = ref(0)
const currentPage = ref(1)
const pageSize = ref(12)
const viewMode = ref<'card'|'list'>('card')
const selectedIds = ref<string[]>([])
const myJobs = ref<any[]>([])

const resumeDrawerVisible = ref(false)
const currentApp = ref<any>(null)
const resumeDetail = ref<any>(null)
const interviewDialogVisible = ref(false)

const filters = reactive({
  keyword: '',
  job_id: route.query.job_id as string || '',
  statuses: [] as string[],
  education: '',
  date_range: null as any,
  sort: 'created_at_desc',
})

const interviewForm = reactive({
  type: 'ONSITE',
  scheduled_at: null as any,
  location: '',
  meeting_link: '',
  accessibility_note: '',
  note: '',
  application_id: '',
})

const statusOptions = [
  { value: 'APPLIED', label: '待处理' },
  { value: 'VIEWED', label: '已查看' },
  { value: 'CONSIDERING', label: '考虑中' },
  { value: 'CHATTED', label: '已沟通' },
  { value: 'INTERVIEW', label: '邀约面试' },
  { value: 'UNSUITABLE', label: '不合适' },
  { value: 'HIRED', label: '已录用' },
]

const disabilityTypes: Record<string, string> = {
  LIMB: '肢体', VISUAL: '视力', HEARING: '听力', SPEECH: '言语', INTELLECTUAL: '智力', MENTAL: '精神',
}
const eduMap: Record<string, string> = { ANY: '不限', JUNIOR_HIGH: '初中', HIGH_SCHOOL: '高中', COLLEGE: '大专', BACHELOR: '本科', MASTER: '研究生' }

function disabilityLabel(t: string) { return disabilityTypes[t] || t }
function eduLabel(v: string) { return eduMap[v] || v || '--' }

function maskName(name: string) {
  if (!name) return '候选人'
  if (name.length === 1) return name
  return name[0] + '*'.repeat(name.length - 1)
}

function formatDate(date: string) {
  return date ? dayjs(date).format('MM-DD HH:mm') : '--'
}

async function loadApplications() {
  loading.value = true
  try {
    const params: any = {
      page: currentPage.value,
      page_size: pageSize.value,
      sort: filters.sort,
    }
    if (filters.keyword) params.keyword = filters.keyword
    if (filters.job_id) params.job_id = filters.job_id
    if (filters.statuses.length) params.statuses = filters.statuses.join(',')
    if (filters.education) params.education = filters.education
    if (filters.date_range?.[0]) params.start_date = dayjs(filters.date_range[0]).format('YYYY-MM-DD')
    if (filters.date_range?.[1]) params.end_date = dayjs(filters.date_range[1]).format('YYYY-MM-DD')

    const data: any = await applicationsApi.list(params)
    applications.value = data?.items || data?.list || []
    total.value = data?.pagination?.total ?? data?.total ?? applications.value.length
  } catch {
    applications.value = []
  } finally {
    loading.value = false
  }
}

async function loadMyJobs() {
  try {
    const data: any = await jobsApi.list({ page_size: 100 })
    myJobs.value = data?.items || data?.list || []
  } catch {
    // ignore
  }
}

function resetFilters() {
  filters.keyword = ''
  filters.job_id = ''
  filters.statuses = []
  filters.education = ''
  filters.date_range = null
  filters.sort = 'created_at_desc'
  currentPage.value = 1
  loadApplications()
}

let debounceTimer: ReturnType<typeof setTimeout>
function debouncedLoad() {
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(loadApplications, 400)
}

function toggleSelect(id: string) {
  const idx = selectedIds.value.indexOf(id)
  if (idx === -1) selectedIds.value.push(id)
  else selectedIds.value.splice(idx, 1)
}

async function changeStatus(app: any, status: string) {
  try {
    await applicationsApi.updateStatus(app.id, status)
    app.status = status
    ElMessage.success('状态已更新')
  } catch {
    // error shown by interceptor
  }
}

async function viewResume(app: any) {
  currentApp.value = app
  resumeDrawerVisible.value = true
  resumeDetail.value = null
  resumeLoading.value = true
  try {
    const data: any = await applicationsApi.get(app.id)
    // 合并 user 基本信息 + resume 简历内容
    const user = data?.user || {}
    const resume = data?.resume || {}
    resumeDetail.value = {
      ...user,
      skills: resume.skills,
      certificates: resume.certificates,
      self_description: resume.self_description,
      summary: resume.self_description,
      resume_file_url: resume.resume_file_url,
      work_experiences: (resume.work_experiences || []).map((we: any) => ({
        company: we.company_name,
        position: we.position,
        start_date: we.start_date,
        end_date: we.end_date,
        description: we.description,
      })),
    }
    if (app.status === 'APPLIED') {
      app.status = 'VIEWED'
    }
  } catch {
    resumeDetail.value = app.user || {}
  } finally {
    resumeLoading.value = false
  }
}

async function startChat(app: any) {
  if (!app) return
  try {
    const data: any = await conversationsApi.initiate(app.id)
    const convId = data?.id || data?.conversation_id
    resumeDrawerVisible.value = false
    router.push(`/messages/${convId}`)
  } catch {
    // error shown by interceptor
  }
}

function inviteInterview(app: any) {
  if (!app) return
  currentApp.value = app
  interviewForm.application_id = app.id
  interviewForm.type = 'ONSITE'
  interviewForm.scheduled_at = null
  interviewForm.location = ''
  interviewForm.meeting_link = ''
  interviewForm.accessibility_note = ''
  interviewForm.note = ''
  interviewDialogVisible.value = true
  resumeDrawerVisible.value = false
}

async function sendInterview() {
  if (!interviewForm.scheduled_at) {
    ElMessage.warning('请选择面试时间')
    return
  }
  interviewSending.value = true
  try {
    await applicationsApi.scheduleInterview(interviewForm.application_id, {
      type: interviewForm.type,
      scheduled_at: interviewForm.scheduled_at,
      location: interviewForm.location,
      meeting_link: interviewForm.meeting_link,
      accessibility_note: interviewForm.accessibility_note,
      note: interviewForm.note,
    })
    // Update application status
    const app = applications.value.find((a: any) => a.id === interviewForm.application_id)
    if (app) app.status = 'INTERVIEW'
    ElMessage.success('面试邀约已发送')
    interviewDialogVisible.value = false
  } finally {
    interviewSending.value = false
  }
}

async function markUnsuitable(app: any) {
  if (!app) return
  try {
    await ElMessageBox.confirm('确定将此申请标记为"不合适"吗？', '确认操作', {
      confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning',
    })
    await applicationsApi.updateStatus(app.id, 'UNSUITABLE')
    app.status = 'UNSUITABLE'
    resumeDrawerVisible.value = false
    ElMessage.success('已标记为不合适')
  } catch {
    // cancelled
  }
}

async function bulkSetLabel() {
  try {
    const { value: label } = await ElMessageBox.prompt('请输入标签名称', '批量标记', {
      confirmButtonText: '确定', cancelButtonText: '取消',
    }) as any
    if (!label) return
    await Promise.all(selectedIds.value.map((id: string) => applicationsApi.setLabel(id, label)))
    ElMessage.success(`已为 ${selectedIds.value.length} 项设置标签`)
    selectedIds.value = []
  } catch {
    // cancelled
  }
}

onMounted(() => {
  loadApplications()
  loadMyJobs()
})
</script>

<style scoped>
.main-layout { display: flex; gap: 16px; align-items: flex-start; }
.filter-sidebar {
  flex: 0 0 240px;
  background: #fff;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 1px 6px rgba(0,0,0,0.06);
  position: sticky;
  top: 20px;
}
.filter-title { font-size: 15px; font-weight: 600; color: #1a1a1a; margin-bottom: 16px; }
.filter-section { margin-bottom: 16px; }
.filter-label { font-size: 13px; color: #888; margin-bottom: 6px; font-weight: 500; }
.checkbox-group { display: flex; flex-direction: column; gap: 6px; }

.apps-area { flex: 1; min-width: 0; }
.stats-bar { padding: 8px 0; font-size: 13px; color: #666; margin-bottom: 12px; }

.card-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 12px; }
.app-card {
  background: #fff;
  border-radius: 12px;
  padding: 16px;
  box-shadow: 0 1px 4px rgba(0,0,0,0.06);
  border: 1.5px solid transparent;
  transition: border-color 0.2s, box-shadow 0.2s;
  position: relative;
}
.app-card:hover { box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
.app-card.selected { border-color: #409eff; background: #f0f7ff; }
.card-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
.candidate-name { font-size: 16px; font-weight: 600; color: #1a1a1a; }
.candidate-meta { font-size: 12px; color: #888; margin-top: 2px; }
.disability-tags { margin-bottom: 10px; }
.app-job { font-size: 13px; color: #666; margin-bottom: 8px; padding-bottom: 8px; border-bottom: 1px solid #f0f0f0; }
.match-tags { display: flex; align-items: center; gap: 4px; margin-bottom: 10px; flex-wrap: wrap; }
.match-score { font-size: 12px; color: #1a6cf7; font-weight: 600; margin-left: 4px; }
.card-actions { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 8px; }
.status-change { display: flex; justify-content: flex-end; }

.view-toggle { display: flex; }

.resume-content { padding-bottom: 40px; }
.resume-section { margin-bottom: 24px; padding-bottom: 20px; border-bottom: 1px solid #f0f0f0; }
.resume-section:last-child { border-bottom: none; }
.resume-section-title { font-size: 15px; font-weight: 600; color: #1a1a1a; margin-bottom: 12px; }
.resume-basic { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.resume-field { display: flex; flex-direction: column; gap: 2px; }
.field-label { font-size: 12px; color: #888; }
.hidden-tip { font-size: 12px; color: #e6a23c; font-style: italic; }
.accessibility-needs {
  margin-top: 10px;
  padding: 8px 12px;
  background: #fff8e1;
  border-radius: 6px;
  font-size: 13px;
  color: #e65100;
  display: flex;
  align-items: center;
  gap: 6px;
}

.timeline { display: flex; flex-direction: column; gap: 16px; }
.timeline-item { display: flex; gap: 12px; }
.timeline-dot { width: 10px; height: 10px; border-radius: 50%; background: #409eff; flex-shrink: 0; margin-top: 5px; }
.exp-title { font-size: 14px; font-weight: 600; color: #1a1a1a; }
.exp-date { font-size: 12px; color: #888; margin: 2px 0; }
.exp-desc { font-size: 13px; color: #555; line-height: 1.5; }

.edu-item { margin-bottom: 10px; }
.edu-school { font-size: 14px; font-weight: 500; }
.edu-degree { font-size: 12px; color: #888; margin-top: 2px; }
</style>
