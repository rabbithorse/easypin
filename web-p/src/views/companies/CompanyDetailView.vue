<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  getCompany, getInspections, createInspection
} from '@/api/companies'
import StatusTag from '@/components/StatusTag.vue'
import { ElMessage } from 'element-plus'
import dayjs from 'dayjs'

const route = useRoute()
const router = useRouter()
const companyId = route.params.id as string

const loading = ref(false)
const company = ref<any>(null)
const trustHistory = ref<any[]>([])
const inspections = ref<any[]>([])
const jobs = ref<any[]>([])

// Inspection dialog
const inspDialogVisible = ref(false)
const inspForm = ref({ date: '', result: 'PASS', note: '', photos: [] as string[] })
const inspLoading = ref(false)

async function loadAll() {
  loading.value = true
  try {
    const [c, insp] = await Promise.all([
      getCompany(companyId) as Promise<any>,
      getInspections(companyId) as Promise<any>,
    ])
    company.value = c
    inspections.value = insp?.items ?? insp ?? []
  } finally {
    loading.value = false
  }
}

async function submitInspection() {
  if (!inspForm.value.date) {
    ElMessage.warning('请选择检查日期')
    return
  }
  inspLoading.value = true
  try {
    await createInspection(companyId, inspForm.value)
    ElMessage.success('检查记录已创建')
    inspDialogVisible.value = false
    getInspections(companyId).then((res: any) => {
      inspections.value = res?.items ?? res ?? []
    })
  } finally {
    inspLoading.value = false
  }
}

const facilityMap: Record<string, string> = {
  RAMP: '无障碍坡道',
  ELEVATOR: '无障碍电梯',
  TOILET: '无障碍卫生间',
  PARKING: '无障碍停车位',
  BRAILLE: '盲文标识',
  SIGN_LANGUAGE: '手语服务',
}

onMounted(loadAll)
</script>

<template>
  <div class="page-container" v-loading="loading">
    <div class="page-header">
      <span class="page-title">企业详情</span>
      <el-button @click="router.back()">返回</el-button>
    </div>

    <template v-if="company">
      <!-- Basic Info -->
      <el-card shadow="never" style="margin-bottom: 16px">
        <template #header>
          <div style="display: flex; align-items: center; gap: 16px">
            <el-avatar :size="56" :src="company.logo" shape="square">
              {{ company.name?.charAt(0) }}
            </el-avatar>
            <div>
              <div style="font-size: 18px; font-weight: 600">{{ company.name }}</div>
              <StatusTag :status="company.status" />
            </div>
          </div>
        </template>
        <el-descriptions :column="3" border size="small">
          <el-descriptions-item label="统一社会信用代码">{{ company.credit_code }}</el-descriptions-item>
          <el-descriptions-item label="行业">{{ company.industry ?? '-' }}</el-descriptions-item>
          <el-descriptions-item label="规模">{{ company.size ?? '-' }}</el-descriptions-item>
          <el-descriptions-item label="城市">{{ company.city ?? '-' }}</el-descriptions-item>
          <el-descriptions-item label="信任分">
            <span style="font-weight: 600; color: #409eff; font-size: 16px">{{ company.trust_score ?? 100 }}</span>
          </el-descriptions-item>
          <el-descriptions-item label="注册时间">{{ dayjs(company.created_at).format('YYYY-MM-DD') }}</el-descriptions-item>
          <el-descriptions-item label="简介" :span="3">{{ company.description ?? '-' }}</el-descriptions-item>
        </el-descriptions>
      </el-card>

      <!-- Accessibility Facilities -->
      <el-card shadow="never" style="margin-bottom: 16px">
        <template #header><span style="font-weight: 600">无障碍设施</span></template>
        <div v-if="company.accessibility_facilities?.length">
          <el-tag
            v-for="f in company.accessibility_facilities"
            :key="f"
            type="success"
            style="margin: 4px"
          >{{ facilityMap[f] ?? f }}</el-tag>
        </div>
        <el-empty v-else description="暂无无障碍设施信息" :image-size="50" />
      </el-card>

      <!-- Business License -->
      <el-card shadow="never" style="margin-bottom: 16px">
        <template #header><span style="font-weight: 600">营业执照</span></template>
        <el-image
          v-if="company.license_image_url"
          :src="company.license_image_url"
          style="width: 280px; height: 200px"
          fit="cover"
          :preview-src-list="[company.license_image_url]"
        />
        <el-empty v-else description="暂无营业执照图片" :image-size="50" />
      </el-card>

      <!-- Trust Score History -->
      <el-card shadow="never" style="margin-bottom: 16px">
        <template #header><span style="font-weight: 600">信任分记录</span></template>
        <el-table :data="trustHistory" border stripe size="small">
          <el-table-column label="时间" width="150">
            <template #default="{ row }">{{ dayjs(row.created_at).format('YYYY-MM-DD HH:mm') }}</template>
          </el-table-column>
          <el-table-column label="变动" width="80">
            <template #default="{ row }">
              <span :style="{ color: row.delta > 0 ? '#67c23a' : '#f56c6c', fontWeight: 600 }">
                {{ row.delta > 0 ? '+' : '' }}{{ row.delta }}
              </span>
            </template>
          </el-table-column>
          <el-table-column label="变后分值" width="100">
            <template #default="{ row }">{{ row.score_after }}</template>
          </el-table-column>
          <el-table-column prop="reason" label="原因" min-width="200" show-overflow-tooltip />
          <el-table-column prop="operator" label="操作员" width="100" />
        </el-table>
      </el-card>

      <!-- Field Inspections -->
      <el-card shadow="never" style="margin-bottom: 16px">
        <template #header>
          <div style="display: flex; justify-content: space-between; align-items: center">
            <span style="font-weight: 600">实地检查记录</span>
            <el-button type="primary" size="small" @click="inspDialogVisible = true">新增检查记录</el-button>
          </div>
        </template>
        <el-table :data="inspections" border stripe size="small">
          <el-table-column label="检查日期" width="120">
            <template #default="{ row }">{{ dayjs(row.date).format('YYYY-MM-DD') }}</template>
          </el-table-column>
          <el-table-column label="结果" width="100">
            <template #default="{ row }">
              <el-tag :type="row.result === 'PASS' ? 'success' : 'danger'" size="small">
                {{ row.result === 'PASS' ? '通过' : '未通过' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="note" label="备注" min-width="200" show-overflow-tooltip />
          <el-table-column prop="inspector" label="检查员" width="100" />
        </el-table>
      </el-card>

      <!-- Company Jobs -->
      <el-card shadow="never">
        <template #header><span style="font-weight: 600">在发布岗位</span></template>
        <el-table :data="jobs" border stripe size="small">
          <el-table-column prop="title" label="岗位名称" min-width="150" show-overflow-tooltip />
          <el-table-column label="薪资" width="130">
            <template #default="{ row }">{{ row.salary_min }}~{{ row.salary_max }}K</template>
          </el-table-column>
          <el-table-column prop="city" label="城市" width="100" />
          <el-table-column label="状态" width="100">
            <template #default="{ row }"><StatusTag :status="row.status" /></template>
          </el-table-column>
          <el-table-column label="发布时间" width="120">
            <template #default="{ row }">{{ dayjs(row.created_at).format('YYYY-MM-DD') }}</template>
          </el-table-column>
        </el-table>
      </el-card>
    </template>

    <!-- Inspection Dialog -->
    <el-dialog v-model="inspDialogVisible" title="新增实地检查记录" width="480px">
      <el-form :model="inspForm" label-width="90px">
        <el-form-item label="检查日期" required>
          <el-date-picker v-model="inspForm.date" type="date" value-format="YYYY-MM-DD" style="width: 100%" />
        </el-form-item>
        <el-form-item label="检查结果">
          <el-radio-group v-model="inspForm.result">
            <el-radio value="PASS">通过</el-radio>
            <el-radio value="FAIL">未通过</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="inspForm.note" type="textarea" :rows="4" placeholder="检查详情..." />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="inspDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="inspLoading" @click="submitInspection">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>


