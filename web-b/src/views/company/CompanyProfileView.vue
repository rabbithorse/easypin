<template>
  <div class="page-container">
    <div class="page-header">
      <h1 class="page-title">企业信息</h1>
      <el-button type="primary" @click="saveCompany" :loading="saving">保存信息</el-button>
    </div>

    <div v-loading="loading" class="profile-layout">
      <!-- Left: Basic Info -->
      <div class="profile-left">
        <div class="card">
          <div class="card-title">基本信息</div>

          <!-- Logo Upload -->
          <div class="logo-section">
            <el-upload
              class="logo-upload"
              :show-file-list="false"
              :before-upload="beforeLogoUpload"
              :http-request="uploadLogo"
              accept="image/*"
            >
              <el-avatar :key="form.logo_url" :size="100" :src="form.logo_url" style="cursor:pointer; border: 2px dashed #ddd;">
                <el-icon style="font-size: 32px;"><Camera /></el-icon>
              </el-avatar>
            </el-upload>
            <div class="logo-tip">点击上传企业 Logo<br><span style="font-size:12px;color:#bbb;">建议 200×200px，支持 JPG/PNG</span></div>
          </div>

          <el-form :model="form" label-width="120px" style="margin-top: 20px;">
            <el-form-item label="企业名称">
              <el-input
                v-model="form.name"
                :disabled="companyApproved"
                :placeholder="companyApproved ? '审核通过后不可修改' : '请输入企业名称'"
              />
              <div v-if="companyApproved" class="field-tip">审核通过后企业名称不可修改</div>
            </el-form-item>
            <el-form-item label="信用代码">
              <el-input
                v-model="form.credit_code"
                :disabled="companyApproved"
                :placeholder="companyApproved ? '审核通过后不可修改' : '18位统一社会信用代码'"
              />
            </el-form-item>
            <el-form-item label="企业简介">
              <el-input
                v-model="form.description"
                type="textarea"
                :rows="5"
                placeholder="介绍企业主要业务、文化氛围（100-500字）"
                maxlength="500"
                show-word-limit
              />
            </el-form-item>
            <el-form-item label="成立日期">
              <el-date-picker
                v-model="form.founded_date"
                type="date"
                placeholder="选择成立日期"
                style="width: 100%;"
                :disabled-date="(d: Date) => d > new Date()"
              />
            </el-form-item>
            <el-form-item label="审核状态">
              <StatusBadge :status="authStore.companyStatus" />
              <div v-if="authStore.companyStatus === 'PENDING'" class="field-tip warning">
                账号正在审核中，预计1-3个工作日完成
              </div>
              <div v-if="authStore.companyStatus === 'REJECTED'" class="field-tip error">
                审核未通过，请修改信息后重新提交
              </div>
            </el-form-item>
          </el-form>
        </div>

        <!-- Trust Score -->
        <div class="card" style="margin-top: 16px;">
          <div class="card-title">企业可信度评分</div>
          <div v-loading="loading" class="trust-score-section">
            <div class="trust-score-main">
              <div class="trust-number" :style="{ color: trustColor }">{{ trustScore }}</div>
              <div class="trust-label">/ 100</div>
            </div>
            <el-progress
              :percentage="trustScore"
              :color="trustColor"
              :stroke-width="12"
              style="margin: 12px 0;"
            />
            <div class="trust-breakdown">
              <div class="breakdown-item" v-for="item in trustBreakdown" :key="item.label">
                <span class="breakdown-label">{{ item.label }}</span>
                <span class="breakdown-value" :style="{ color: item.value >= 0 ? '#67c23a' : '#f56c6c' }">
                  {{ item.value >= 0 ? '+' : '' }}{{ item.value }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Right: Accessibility Facilities -->
      <div class="profile-right">
        <div class="card">
          <div class="card-title">无障碍设施</div>
          <el-alert type="info" show-icon :closable="false" style="margin-bottom: 16px;">
            <template #title>完善无障碍设施信息有助于：1. 提升系统推荐权重 2. 向求职者展示包容文化 3. 提高可信度评分</template>
          </el-alert>
          <AccessibilityFacilitySelector v-model="form.accessibility_facilities" category="all" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { companyApi } from '@/api/company'
import { useAuthStore } from '@/stores/auth'
import { ElMessage } from 'element-plus'
import StatusBadge from '@/components/StatusBadge.vue'
import AccessibilityFacilitySelector from '@/components/AccessibilityFacilitySelector.vue'

const authStore = useAuthStore()
const loading = ref(false)
const saving = ref(false)

const form = reactive({
  name: '',
  credit_code: '',
  description: '',
  founded_date: '' as any,
  logo_url: '',
  accessibility_facilities: [] as string[],
})

const trustScore = ref(0)
const trustBreakdown = ref([
  { label: '基础分', value: 50 },
  { label: '安置奖励', value: 0 },
  { label: '设施奖励', value: 0 },
  { label: '扣分项', value: 0 },
])

const companyApproved = computed(() => authStore.companyStatus === 'ACTIVE' || authStore.companyStatus === 'NORMAL')
const trustColor = computed(() => {
  if (trustScore.value >= 80) return '#67c23a'
  if (trustScore.value >= 60) return '#409eff'
  if (trustScore.value >= 40) return '#e6a23c'
  return '#f56c6c'
})

async function loadCompany() {
  loading.value = true
  try {
    const data: any = await companyApi.get()
    if (data) {
      form.name = data.name || ''
      form.credit_code = data.credit_code || ''
      form.description = data.description || ''
      form.founded_date = data.founded_date || ''
      form.logo_url = data.logo_url || ''
      // accessibility_facilities stored as dict on backend; selector uses string[]
      const af = data.accessibility_facilities
      form.accessibility_facilities = af
        ? (Array.isArray(af) ? af : Object.keys(af).filter(k => af[k]))
        : []
      trustScore.value = data.trust_score || 0
      if (data.trust_breakdown) {
        trustBreakdown.value = data.trust_breakdown
      } else {
        trustBreakdown.value = [
          { label: '基础分', value: 50 },
          { label: '安置奖励', value: Math.min(20, (data.disabled_hire_count || 0) * 5) },
          { label: '设施奖励', value: Math.min(20, (form.accessibility_facilities.length) * 2) },
          { label: '扣分项', value: 0 },
        ]
      }
      authStore.updateCompany({ id: data.id, name: data.name, status: data.status, trust_score: data.trust_score })
    }
  } catch {
    // ignore
  } finally {
    loading.value = false
  }
}

async function saveCompany() {
  saving.value = true
  try {
    // Convert string[] to dict for backend
    const facilitiesDict = Object.fromEntries(form.accessibility_facilities.map(k => [k, true]))
    const payload: any = {
      description: form.description,
      accessibility_facilities: facilitiesDict,
    }
    if (!companyApproved.value) {
      payload.name = form.name
    }
    if (form.founded_date) payload.founded_at = form.founded_date
    const data: any = await companyApi.update(payload)
    if (data) {
      trustScore.value = data.trust_score || trustScore.value
      authStore.updateCompany({ id: data.id, name: data.name, status: data.status, trust_score: data.trust_score })
    }
    ElMessage.success('企业信息已保存')
  } catch {
    // error shown by http interceptor
  } finally {
    saving.value = false
  }
}

async function beforeLogoUpload(file: File) {
  if (!file.type.startsWith('image/')) {
    ElMessage.error('请上传图片文件')
    return false
  }
  if (file.size > 5 * 1024 * 1024) {
    ElMessage.error('图片大小不能超过5MB')
    return false
  }
  return true
}

async function uploadLogo({ file }: { file: File }) {
  try {
    const data: any = await companyApi.uploadLogo(file)
    form.logo_url = data?.logo_url || ''
    ElMessage.success('Logo 上传成功')
  } catch {
    // error shown by http interceptor
  }
}

onMounted(loadCompany)
</script>

<style scoped>
.profile-layout { display: flex; gap: 16px; align-items: flex-start; }
.profile-left { flex: 0 0 440px; display: flex; flex-direction: column; gap: 0; }
.profile-right { flex: 1; }
.card {
  background: #fff;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 1px 6px rgba(0,0,0,0.06);
  margin-bottom: 16px;
}
.card-title { font-size: 15px; font-weight: 600; color: #1a1a1a; margin-bottom: 20px; padding-bottom: 12px; border-bottom: 1px solid #f0f0f0; }

.logo-section { display: flex; align-items: center; gap: 20px; padding: 16px; background: #f8faff; border-radius: 10px; margin-bottom: 8px; }
.logo-upload :deep(.el-upload) { display: block; }
.logo-tip { font-size: 13px; color: #666; }

.field-tip { font-size: 12px; color: #888; margin-top: 4px; }
.field-tip.warning { color: #e6a23c; }
.field-tip.error { color: #f56c6c; }

.trust-score-section { }
.trust-score-main { display: flex; align-items: baseline; gap: 4px; }
.trust-number { font-size: 48px; font-weight: 700; }
.trust-label { font-size: 20px; color: #aaa; }
.trust-breakdown { display: flex; flex-direction: column; gap: 8px; margin-top: 12px; }
.breakdown-item { display: flex; justify-content: space-between; align-items: center; font-size: 13px; padding: 6px 0; border-bottom: 1px solid #f5f5f5; }
.breakdown-label { color: #666; }
.breakdown-value { font-weight: 600; }
</style>
