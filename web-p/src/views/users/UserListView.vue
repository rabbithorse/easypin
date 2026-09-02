<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getUsers, updateUserStatus, reviewCert } from '@/api/users'
import StatusTag from '@/components/StatusTag.vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance } from 'element-plus'
import dayjs from 'dayjs'

import { Search } from '@element-plus/icons-vue'
import { disabilityLabel } from '@/utils/labels'
const router = useRouter()
const loading = ref(false)
const list = ref<any[]>([])
const total = ref(0)

const filter = reactive({
  name: '',
  phone: '',
  disability_type: '',
  status: '',
  page: 1,
  page_size: 20,
})

// Cert review dialog
const certDialogVisible = ref(false)
const certUser = ref<any>(null)
const certRejectReason = ref('')
const certLoading = ref(false)

async function loadData() {
  loading.value = true
  try {
    const res: any = await getUsers(filter)
    list.value = res?.items ?? res ?? []
    total.value = res?.pagination?.total ?? res?.total ?? list.value.length
  } catch {
    list.value = []
  } finally {
    loading.value = false
  }
}

function maskPhone(phone: string) {
  if (!phone) return '-'
  return phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2')
}

function goDetail(id: string) {
  router.push(`/users/${id}`)
}

function openCertReview(user: any) {
  certUser.value = user
  certRejectReason.value = ''
  certDialogVisible.value = true
}

async function submitCertReview(action: 'approve' | 'reject') {
  if (action === 'reject' && !certRejectReason.value.trim()) {
    ElMessage.warning('请输入拒绝原因')
    return
  }
  certLoading.value = true
  try {
    await reviewCert(certUser.value.id, action === 'approve', certRejectReason.value)
    ElMessage.success(action === 'approve' ? '已通过认证' : '已拒绝认证')
    certDialogVisible.value = false
    loadData()
  } finally {
    certLoading.value = false
  }
}

async function toggleBan(user: any) {
  const isBanned = user.status === 'BANNED'
  const msg = isBanned ? `确认解封用户「${user.name}」？` : `确认封禁用户「${user.name}」？`
  try {
    await ElMessageBox.confirm(msg, '确认操作', { type: 'warning' })
    await updateUserStatus(user.id, isBanned ? 'ACTIVE' : 'BANNED')
    ElMessage.success(isBanned ? '解封成功' : '封禁成功')
    loadData()
  } catch {}
}

onMounted(loadData)
</script>

<template>
  <div class="page-container">
    <div class="page-header">
      <span class="page-title">用户管理</span>
    </div>

    <el-card shadow="never" style="margin-bottom: 16px">
      <div class="search-bar">
        <el-input v-model="filter.name" placeholder="用户姓名" clearable style="width: 130px" />
        <el-input v-model="filter.phone" placeholder="手机号" clearable style="width: 140px" />
        <el-select v-model="filter.disability_type" placeholder="残疾类型" clearable style="width: 130px">
          <el-option label="视力残疾" value="VISUAL" />
          <el-option label="听力残疾" value="HEARING" />
          <el-option label="言语残疾" value="SPEECH" />
          <el-option label="肢体残疾" value="PHYSICAL" />
          <el-option label="智力残疾" value="INTELLECTUAL" />
          <el-option label="精神残疾" value="MENTAL" />
          <el-option label="多重残疾" value="MULTIPLE" />
        </el-select>
        <el-select v-model="filter.status" placeholder="账号状态" clearable style="width: 120px">
          <el-option label="待审核" value="PENDING" />
          <el-option label="正常" value="ACTIVE" />
          <el-option label="已拒绝" value="REJECTED" />
          <el-option label="已封禁" value="BANNED" />
        </el-select>
        <el-button type="primary" :icon="Search" @click="() => { filter.page = 1; loadData() }">搜索</el-button>
        <el-button @click="() => { filter.name = ''; filter.phone = ''; filter.disability_type = ''; filter.status = ''; filter.page = 1; loadData() }">重置</el-button>
      </div>
    </el-card>

    <el-card shadow="never">
      <el-table :data="list" v-loading="loading" border stripe>
        <el-table-column label="用户" min-width="160">
          <template #default="{ row }">
            <div style="display: flex; align-items: center; gap: 8px">
              <el-avatar :size="32" :src="row.avatar">{{ row.name?.charAt(0) }}</el-avatar>
              <span>{{ row.name }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="手机号" width="130">
          <template #default="{ row }">{{ maskPhone(row.phone) }}</template>
        </el-table-column>
        <el-table-column label="残疾类型" width="140">
          <template #default="{ row }">
            <el-tag
              v-for="t in (row.disability_types ?? []).slice(0, 2)"
              :key="t"
              size="small"
              style="margin-right: 4px"
            >{{ disabilityLabel(t) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }"><StatusTag :status="row.status" /></template>
        </el-table-column>
        <el-table-column label="注册时间" width="150">
          <template #default="{ row }">{{ dayjs(row.created_at).format('YYYY-MM-DD') }}</template>
        </el-table-column>
        <el-table-column label="求职状态" width="110">
          <template #default="{ row }">
            <el-tag size="small" type="info">{{ row.employment_status ?? '未知' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button size="small" link type="primary" @click="goDetail(row.id)">查看</el-button>
            <el-button
              v-if="row.status === 'PENDING'"
              size="small"
              link
              type="warning"
              @click="openCertReview(row)"
            >审核证件</el-button>
            <el-button
              size="small"
              link
              :type="row.status === 'BANNED' ? 'success' : 'danger'"
              @click="toggleBan(row)"
            >{{ row.status === 'BANNED' ? '解封' : '封禁' }}</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div style="display: flex; justify-content: flex-end; margin-top: 16px">
        <el-pagination
          v-model:current-page="filter.page"
          v-model:page-size="filter.page_size"
          :total="total"
          :page-sizes="[20, 50, 100]"
          layout="total, sizes, prev, pager, next"
          @change="() => loadData()"
        />
      </div>
    </el-card>

    <!-- Cert Review Dialog -->
    <el-dialog v-model="certDialogVisible" title="残疾证件审核" width="600px">
      <div v-if="certUser">
        <el-descriptions :column="2" border size="small" style="margin-bottom: 16px">
          <el-descriptions-item label="姓名">{{ certUser.name }}</el-descriptions-item>
          <el-descriptions-item label="手机">{{ maskPhone(certUser.phone) }}</el-descriptions-item>
          <el-descriptions-item label="残疾类型">{{ (certUser.disability_types ?? []).map(disabilityLabel).join('、') }}</el-descriptions-item>
          <el-descriptions-item label="残疾等级">{{ certUser.disability_level ?? '-' }}</el-descriptions-item>
        </el-descriptions>

        <div style="margin-bottom: 16px">
          <div style="font-size: 13px; color: #666; margin-bottom: 8px">证件图片</div>
          <el-image
            v-if="certUser.cert_image_url"
            :src="certUser.cert_image_url"
            style="width: 100%; max-height: 300px; object-fit: contain; border: 1px solid #e0e0e0; border-radius: 6px"
            fit="contain"
          >
            <template #error>
              <div style="text-align: center; padding: 40px; color: #aaa; background: #f5f5f5">
                <el-icon :size="40"><Picture /></el-icon>
                <div style="margin-top: 8px">暂无图片</div>
              </div>
            </template>
          </el-image>
          <div v-else style="text-align: center; padding: 40px; background: #f5f5f5; border-radius: 6px; color: #aaa">
            暂无证件图片
          </div>
        </div>

        <el-form>
          <el-form-item label="拒绝原因（拒绝时必填）">
            <el-input v-model="certRejectReason" type="textarea" :rows="3" placeholder="请说明拒绝原因..." />
          </el-form-item>
        </el-form>
      </div>
      <template #footer>
        <el-button @click="certDialogVisible = false">取消</el-button>
        <el-button type="danger" :loading="certLoading" @click="submitCertReview('reject')">拒绝</el-button>
        <el-button type="primary" :loading="certLoading" @click="submitCertReview('approve')">通过认证</el-button>
      </template>
    </el-dialog>
  </div>
</template>


