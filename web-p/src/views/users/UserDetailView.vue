<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getUser, updateUserStatus, reviewCert } from "@/api/users"
import StatusTag from '@/components/StatusTag.vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import dayjs from 'dayjs'

const route = useRoute()
const router = useRouter()
const userId = route.params.id as string

const loading = ref(false)
const user = ref<any>(null)
const applications = ref<any[]>([])
const appTotal = ref(0)
const appPage = ref(1)

const rejectDialogVisible = ref(false)
const rejectReason = ref('')
const actionLoading = ref(false)

async function loadUser() {
  loading.value = true
  try {
    user.value = await getUser(userId) as any
  } finally {
    loading.value = false
  }
}

async function loadApplications() {
  try {
    const res: any = await getUserApplications(userId, { page: appPage.value, page_size: 10 })
    applications.value = res?.items ?? res ?? []
    appTotal.value = res?.total ?? applications.value.length
  } catch {
    applications.value = []
  }
}

async function handleApprove() {
  try {
    await ElMessageBox.confirm('确认通过该用户的残疾证认证？', '确认', { type: 'info' })
    actionLoading.value = true
    await reviewCert(userId, true)
    ElMessage.success('认证已通过')
    loadUser()
  } catch {
  } finally {
    actionLoading.value = false
  }
}

function openRejectDialog() {
  rejectReason.value = ''
  rejectDialogVisible.value = true
}

async function handleReject() {
  if (!rejectReason.value.trim()) {
    ElMessage.warning('请输入拒绝原因')
    return
  }
  actionLoading.value = true
  try {
    await reviewCert(userId, false, rejectReason.value)
    ElMessage.success('已拒绝认证')
    rejectDialogVisible.value = false
    loadUser()
  } finally {
    actionLoading.value = false
  }
}

async function handleBan() {
  const isBanned = user.value?.status === 'BANNED'
  try {
    await ElMessageBox.confirm(
      isBanned ? '确认解封该用户？' : '确认封禁该用户？',
      '确认', { type: 'warning' }
    )
    actionLoading.value = true
    await updateUserStatus(userId, isBanned ? 'ACTIVE' : 'BANNED')
    ElMessage.success(isBanned ? '解封成功' : '封禁成功')
    loadUser()
  } catch {
  } finally {
    actionLoading.value = false
  }
}

const disabilityTypeMap: Record<string, string> = {
  VISUAL: '视力残疾',
  HEARING: '听力残疾',
  SPEECH: '言语残疾',
  PHYSICAL: '肢体残疾',
  INTELLECTUAL: '智力残疾',
  MENTAL: '精神残疾',
  MULTIPLE: '多重残疾',
}

onMounted(() => {
  loadUser()
  loadApplications()
})
</script>

<template>
  <div class="page-container" v-loading="loading">
    <div class="page-header">
      <span class="page-title">用户详情</span>
      <div style="display: flex; gap: 8px">
        <el-button @click="router.back()">返回</el-button>
        <template v-if="user">
          <el-button
            v-if="user.status === 'PENDING'"
            type="primary"
            :loading="actionLoading"
            @click="handleApprove"
          >通过认证</el-button>
          <el-button
            v-if="user.status === 'PENDING'"
            type="danger"
            :loading="actionLoading"
            @click="openRejectDialog"
          >拒绝认证</el-button>
          <el-button
            :type="user.status === 'BANNED' ? 'success' : 'danger'"
            :loading="actionLoading"
            @click="handleBan"
          >{{ user.status === 'BANNED' ? '解封账号' : '封禁账号' }}</el-button>
        </template>
      </div>
    </div>

    <template v-if="user">
      <!-- Basic Info -->
      <el-card shadow="never" style="margin-bottom: 16px">
        <template #header><span style="font-weight: 600">基本信息</span></template>
        <div style="display: flex; gap: 24px">
          <el-avatar :size="80" :src="user.avatar" style="flex-shrink: 0">
            {{ user.name?.charAt(0) }}
          </el-avatar>
          <div style="flex: 1">
            <el-descriptions :column="3" border size="small">
              <el-descriptions-item label="姓名">{{ user.name }}</el-descriptions-item>
              <el-descriptions-item label="手机号">{{ user.phone }}</el-descriptions-item>
              <el-descriptions-item label="状态">
                <StatusTag :status="user.status" />
              </el-descriptions-item>
              <el-descriptions-item label="性别">{{ user.gender === 'M' ? '男' : user.gender === 'F' ? '女' : '-' }}</el-descriptions-item>
              <el-descriptions-item label="年龄">{{ user.age ?? '-' }}</el-descriptions-item>
              <el-descriptions-item label="学历">{{ user.education ?? '-' }}</el-descriptions-item>
              <el-descriptions-item label="注册时间">{{ dayjs(user.created_at).format('YYYY-MM-DD HH:mm') }}</el-descriptions-item>
              <el-descriptions-item label="求职状态">{{ user.employment_status ?? '-' }}</el-descriptions-item>
              <el-descriptions-item label="所在城市">{{ user.city ?? '-' }}</el-descriptions-item>
            </el-descriptions>
          </div>
        </div>
      </el-card>

      <!-- Disability Info -->
      <el-card shadow="never" style="margin-bottom: 16px">
        <template #header><span style="font-weight: 600">残疾信息</span></template>
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="残疾类型">
            <el-tag
              v-for="t in (user.disability_types ?? [])"
              :key="t"
              size="small"
              style="margin-right: 4px"
            >{{ disabilityTypeMap[t] ?? t }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="残疾等级">{{ user.disability_level ?? '-' }}</el-descriptions-item>
          <el-descriptions-item label="残疾证号">{{ user.cert_number ?? '-' }}</el-descriptions-item>
          <el-descriptions-item label="认证状态">
            <el-tag :type="user.cert_verified ? 'success' : 'warning'" size="small">
              {{ user.cert_verified ? '已认证' : '未认证' }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="证件图片" :span="2">
            <el-image
              v-if="user.cert_image_url"
              :src="user.cert_image_url"
              style="width: 200px; height: 130px"
              fit="cover"
              :preview-src-list="[user.cert_image_url]"
            />
            <span v-else style="color: #aaa">暂无图片</span>
          </el-descriptions-item>
        </el-descriptions>
      </el-card>

      <!-- Resume -->
      <el-card shadow="never" style="margin-bottom: 16px">
        <template #header><span style="font-weight: 600">简历信息</span></template>
        <el-row :gutter="16">
          <el-col :span="12">
            <div style="font-size: 13px; font-weight: 600; margin-bottom: 8px; color: #555">技能标签</div>
            <div>
              <el-tag
                v-for="s in (user.skills ?? [])"
                :key="s"
                size="small"
                style="margin: 2px"
              >{{ s }}</el-tag>
              <span v-if="!user.skills?.length" style="color: #aaa; font-size: 13px">暂无</span>
            </div>
          </el-col>
          <el-col :span="12">
            <div style="font-size: 13px; font-weight: 600; margin-bottom: 8px; color: #555">证书</div>
            <div>
              <el-tag
                v-for="c in (user.certificates ?? [])"
                :key="c"
                type="success"
                size="small"
                style="margin: 2px"
              >{{ c }}</el-tag>
              <span v-if="!user.certificates?.length" style="color: #aaa; font-size: 13px">暂无</span>
            </div>
          </el-col>
        </el-row>

        <div style="margin-top: 16px">
          <div style="font-size: 13px; font-weight: 600; margin-bottom: 8px; color: #555">工作经历</div>
          <el-timeline v-if="user.work_experiences?.length">
            <el-timeline-item
              v-for="exp in user.work_experiences"
              :key="exp.id"
              :timestamp="`${exp.start_date} ~ ${exp.end_date ?? '至今'}`"
              placement="top"
              type="primary"
            >
              <div style="font-weight: 600">{{ exp.company }} · {{ exp.title }}</div>
              <div style="color: #666; font-size: 12px; margin-top: 4px">{{ exp.description }}</div>
            </el-timeline-item>
          </el-timeline>
          <div v-else style="color: #aaa; font-size: 13px">暂无工作经历</div>
        </div>
      </el-card>

      <!-- Application History -->
      <el-card shadow="never">
        <template #header><span style="font-weight: 600">投递记录</span></template>
        <el-table :data="applications" border stripe size="small">
          <el-table-column prop="job_title" label="岗位名称" min-width="150" show-overflow-tooltip />
          <el-table-column prop="company_name" label="企业" width="150" show-overflow-tooltip />
          <el-table-column label="状态" width="100">
            <template #default="{ row }"><StatusTag :status="row.status" /></template>
          </el-table-column>
          <el-table-column label="投递时间" width="150">
            <template #default="{ row }">{{ dayjs(row.created_at).format('YYYY-MM-DD') }}</template>
          </el-table-column>
        </el-table>
        <div style="display: flex; justify-content: flex-end; margin-top: 12px">
          <el-pagination
            v-model:current-page="appPage"
            :total="appTotal"
            :page-size="10"
            layout="total, prev, pager, next"
            @current-change="loadApplications"
          />
        </div>
      </el-card>
    </template>

    <!-- Reject Dialog -->
    <el-dialog v-model="rejectDialogVisible" title="拒绝认证" width="400px">
      <el-form>
        <el-form-item label="拒绝原因" required>
          <el-input v-model="rejectReason" type="textarea" :rows="4" placeholder="请输入拒绝原因..." />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="rejectDialogVisible = false">取消</el-button>
        <el-button type="danger" :loading="actionLoading" @click="handleReject">确认拒绝</el-button>
      </template>
    </el-dialog>
  </div>
</template>


