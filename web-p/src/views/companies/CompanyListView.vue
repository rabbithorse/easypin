<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getCompanies, updateCompanyStatus, adjustTrustScore } from '@/api/companies'
import StatusTag from '@/components/StatusTag.vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance } from 'element-plus'
import dayjs from 'dayjs'

import { Search } from '@element-plus/icons-vue'
const router = useRouter()
const loading = ref(false)
const list = ref<any[]>([])
const total = ref(0)

const filter = reactive({
  name: '',
  status: '',
  credit_code: '',
  page: 1,
  page_size: 20,
})

// Trust score dialog
const trustDialogVisible = ref(false)
const trustCompany = ref<any>(null)
const trustFormRef = ref<FormInstance>()
const trustForm = reactive({ delta: 0, reason: '' })
const trustLoading = ref(false)

async function loadData() {
  loading.value = true
  try {
    const res: any = await getCompanies(filter)
    list.value = res?.items ?? res ?? []
    total.value = res?.pagination?.total ?? res?.total ?? list.value.length
  } catch {
    list.value = []
  } finally {
    loading.value = false
  }
}

async function handleStatus(company: any, status: string) {
  const labelMap: Record<string, string> = {
    ACTIVE: '审核通过',
    REJECTED: '拒绝审核',
    BANNED: '封禁企业',
  }
  try {
    await ElMessageBox.confirm(`确认${labelMap[status]}「${company.name}」？`, '确认', { type: 'warning' })
    await updateCompanyStatus(company.id, status)
    ElMessage.success('操作成功')
    loadData()
  } catch {}
}

function openTrustDialog(company: any) {
  trustCompany.value = company
  trustForm.delta = 0
  trustForm.reason = ''
  trustDialogVisible.value = true
}

async function submitTrustAdjust() {
  if (!trustForm.reason.trim()) {
    ElMessage.warning('请输入调整原因')
    return
  }
  trustLoading.value = true
  try {
    await adjustTrustScore(trustCompany.value.id, trustForm.delta, trustForm.reason)
    ElMessage.success('信任分调整成功')
    trustDialogVisible.value = false
    loadData()
  } finally {
    trustLoading.value = false
  }
}

onMounted(loadData)
</script>

<template>
  <div class="page-container">
    <div class="page-header">
      <span class="page-title">企业管理</span>
    </div>

    <el-card shadow="never" style="margin-bottom: 16px">
      <div class="search-bar">
        <el-input v-model="filter.name" placeholder="企业名称" clearable style="width: 180px" />
        <el-input v-model="filter.credit_code" placeholder="统一社会信用代码" clearable style="width: 200px" />
        <el-select v-model="filter.status" placeholder="状态" clearable style="width: 120px">
          <el-option label="全部" value="" />
          <el-option label="待审核" value="PENDING" />
          <el-option label="正常" value="ACTIVE" />
          <el-option label="已拒绝" value="REJECTED" />
          <el-option label="已封禁" value="BANNED" />
        </el-select>
        <el-button type="primary" :icon="Search" @click="() => { filter.page = 1; loadData() }">搜索</el-button>
        <el-button @click="() => { filter.name = ''; filter.credit_code = ''; filter.status = ''; filter.page = 1; loadData() }">重置</el-button>
      </div>
    </el-card>

    <el-card shadow="never">
      <el-table :data="list" v-loading="loading" border stripe>
        <el-table-column label="企业" min-width="200">
          <template #default="{ row }">
            <div style="display: flex; align-items: center; gap: 10px">
              <el-avatar :size="36" :src="row.logo" shape="square">
                {{ row.name?.charAt(0) }}
              </el-avatar>
              <div>
                <div style="font-weight: 500">{{ row.name }}</div>
                <div style="font-size: 11px; color: #aaa">{{ row.industry ?? '-' }}</div>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="credit_code" label="信用代码" width="180" show-overflow-tooltip />
        <el-table-column label="状态" width="100">
          <template #default="{ row }"><StatusTag :status="row.status" /></template>
        </el-table-column>
        <el-table-column label="信任分" width="100">
          <template #default="{ row }">
            <span :style="{ color: (row.trust_score ?? 100) >= 80 ? '#67c23a' : (row.trust_score ?? 100) >= 60 ? '#e6a23c' : '#f56c6c', fontWeight: 600 }">
              {{ row.trust_score ?? 100 }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="注册时间" width="120">
          <template #default="{ row }">{{ dayjs(row.created_at).format('YYYY-MM-DD') }}</template>
        </el-table-column>
        <el-table-column label="操作" width="260" fixed="right">
          <template #default="{ row }">
            <el-button size="small" link type="primary" @click="router.push(`/companies/${row.id}`)">详情</el-button>
            <template v-if="row.status === 'PENDING'">
              <el-button size="small" link type="success" @click="handleStatus(row, 'ACTIVE')">通过</el-button>
              <el-button size="small" link type="danger" @click="handleStatus(row, 'REJECTED')">拒绝</el-button>
            </template>
            <el-button
              v-if="row.status === 'ACTIVE'"
              size="small"
              link
              type="danger"
              @click="handleStatus(row, 'BANNED')"
            >封禁</el-button>
            <el-button
              v-if="row.status === 'BANNED'"
              size="small"
              link
              type="success"
              @click="handleStatus(row, 'ACTIVE')"
            >解封</el-button>
            <el-button size="small" link type="warning" @click="openTrustDialog(row)">调整信任分</el-button>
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

    <!-- Trust Score Dialog -->
    <el-dialog v-model="trustDialogVisible" title="调整信任分" width="420px">
      <div v-if="trustCompany" style="margin-bottom: 16px">
        <span style="color: #666">企业：</span>
        <span style="font-weight: 600">{{ trustCompany.name }}</span>
        <span style="margin-left: 12px; color: #666">当前信任分：</span>
        <span style="font-weight: 600; color: #409eff">{{ trustCompany.trust_score ?? 100 }}</span>
      </div>
      <el-form label-width="90px">
        <el-form-item label="调整分值" required>
          <el-input-number v-model="trustForm.delta" :min="-100" :max="100" :step="5" />
          <span style="margin-left: 8px; color: #666; font-size: 12px">
            (调整后: {{ (trustCompany?.trust_score ?? 100) + trustForm.delta }})
          </span>
        </el-form-item>
        <el-form-item label="调整原因" required>
          <el-input v-model="trustForm.reason" type="textarea" :rows="3" placeholder="请输入调整原因..." />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="trustDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="trustLoading" @click="submitTrustAdjust">确认调整</el-button>
      </template>
    </el-dialog>
  </div>
</template>


