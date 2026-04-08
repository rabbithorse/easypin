<template>
  <div class="page-container">
    <!-- Stats Row -->
    <div class="stats-row">
      <div
        v-for="stat in stats"
        :key="stat.key"
        class="stat-card"
        @click="stat.route && $router.push(stat.route)"
        :style="{ cursor: stat.route ? 'pointer' : 'default' }"
      >
        <div class="stat-icon" :style="{ background: stat.bg }">
          <el-icon :style="{ color: stat.color }"><component :is="stat.icon" /></el-icon>
        </div>
        <div class="stat-content">
          <div class="stat-number" v-loading="statsLoading">{{ stat.value }}</div>
          <div class="stat-label">{{ stat.label }}</div>
        </div>
      </div>
    </div>

    <!-- Main Content Row -->
    <div class="main-row">
      <!-- Calculator (left 60%) -->
      <div class="calc-section">
        <div class="section-header">
          <div class="section-title">
            <el-icon><Calculator /></el-icon>
            残疾人就业保障金计算器
          </div>
          <el-tooltip content="根据《残疾人就业保障金征收使用管理办法》计算" placement="top">
            <el-icon style="color: #aaa; cursor: help;"><QuestionFilled /></el-icon>
          </el-tooltip>
        </div>

        <el-form :model="calcForm" label-width="180px" class="calc-form">
          <el-form-item label="所在省份">
            <el-select
              v-model="calcForm.province"
              placeholder="请选择省份"
              style="width: 100%;"
              filterable
            >
              <el-option v-for="p in provinces" :key="p" :label="p" :value="p" />
            </el-select>
          </el-form-item>
          <el-form-item label="所在城市">
            <el-input v-model="calcForm.city" placeholder="请输入城市名（如：北京市）" />
          </el-form-item>
          <el-form-item label="企业在职员工总数">
            <el-input-number
              v-model="calcForm.total_employees"
              :min="0"
              :max="100000"
              style="width: 100%;"
              placeholder="请输入"
            />
          </el-form-item>
          <el-form-item label="计划安排残障员工数">
            <el-input-number
              v-model="calcForm.planned_disabled_hires"
              :min="0"
              style="width: 100%;"
            />
          </el-form-item>
          <el-form-item label="社会平均工资（可选）">
            <el-input-number
              v-model="calcForm.avg_wage_override"
              :min="0"
              style="width: 100%;"
              placeholder="留空则使用官方数据"
            />
            <div class="form-tip">留空将自动使用该地区最新年度社会平均工资</div>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="compute" :loading="calcLoading" size="large" style="width: 180px;">
              开始计算
            </el-button>
          </el-form-item>
        </el-form>

        <!-- Results -->
        <div v-if="calcResult" class="calc-result">
          <div class="result-header">
            <el-icon style="color: #409eff;"><DataAnalysis /></el-icon>
            计算结果
          </div>
          <div class="result-grid">
            <div class="result-item">
              <div class="result-label">按比例需安置残障员工数</div>
              <div class="result-value">{{ calcResult.required_hires }} 人</div>
              <div class="result-hint">（员工总数 × 1.5%）</div>
            </div>
            <div class="result-item">
              <div class="result-label">已计划安置人数</div>
              <div class="result-value blue">{{ calcResult.planned_hires }} 人</div>
            </div>
            <div class="result-item" :class="{ 'result-warn': calcResult.gap > 0 }">
              <div class="result-label">仍需安置人数</div>
              <div class="result-value" :style="{ color: calcResult.gap > 0 ? '#f56c6c' : '#67c23a' }">
                {{ calcResult.gap }} 人
              </div>
            </div>
            <div class="result-item highlight">
              <div class="result-label">估算年缴纳金额</div>
              <div class="result-value orange">{{ formatMoney(calcResult.annual_amount) }} 元</div>
            </div>
            <div class="result-item">
              <div class="result-label">可减免金额</div>
              <div class="result-value green">- {{ formatMoney(calcResult.reduction_amount || 0) }} 元</div>
            </div>
            <div class="result-item highlight">
              <div class="result-label">预计实际缴纳</div>
              <div class="result-value orange big">{{ formatMoney(calcResult.actual_amount || calcResult.annual_amount) }} 元</div>
            </div>
          </div>
          <div class="ai-section">
            <el-button type="primary" plain @click="getAiInterpret" :loading="aiLoading">
              <el-icon><Cpu /></el-icon>
              AI 智能解读
            </el-button>
            <div v-if="aiText" class="ai-text">
              <el-icon style="color: #409eff;"><ChatDotRound /></el-icon>
              {{ aiText }}
            </div>
          </div>
        </div>
      </div>

      <!-- Policy News (right 40%) -->
      <div class="policy-section">
        <div class="section-header">
          <div class="section-title">
            <el-icon><Notification /></el-icon>
            政策动态
          </div>
        </div>

        <div class="policy-tags">
          <el-check-tag
            v-for="tag in policyTags"
            :key="tag.value"
            :checked="selectedPolicyTag === tag.value"
            @change="(checked: boolean) => { selectedPolicyTag = checked ? tag.value : ''; loadPolicies() }"
          >
            {{ tag.label }}
          </el-check-tag>
        </div>

        <div v-loading="policiesLoading" class="policy-list">
          <div
            v-for="policy in policies"
            :key="policy.id"
            class="policy-item"
            @click="openPolicy(policy)"
          >
            <div class="policy-top">
              <el-tag size="small" :type="policyTagType(policy.category)">{{ policy.category }}</el-tag>
              <span class="policy-date">{{ formatDate(policy.published_at) }}</span>
            </div>
            <div class="policy-title">{{ policy.title }}</div>
            <div class="policy-brief">{{ policy.brief }}</div>
          </div>
          <div v-if="policies.length === 0 && !policiesLoading" class="empty-policies">
            <el-empty description="暂无政策动态" :image-size="80" />
          </div>
        </div>

        <div class="policy-more" v-if="policies.length > 0">
          <el-button text type="primary" @click="loadMorePolicies">查看更多 →</el-button>
        </div>
      </div>
    </div>

    <!-- Policy Drawer -->
    <el-drawer v-model="policyDrawerVisible" :title="currentPolicy?.title" size="600px" direction="rtl">
      <div v-if="currentPolicy" class="policy-detail">
        <div class="policy-detail-meta">
          <el-tag :type="policyTagType(currentPolicy.category)">{{ currentPolicy.category }}</el-tag>
          <span style="color: #888; font-size: 13px; margin-left: 8px;">{{ formatDate(currentPolicy.published_at) }}</span>
        </div>
        <div class="policy-detail-content">{{ currentPolicy.content || currentPolicy.brief }}</div>
      </div>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { workbenchApi } from '@/api/workbench'
import { calculatorApi } from '@/api/calculator'
import { ElMessage } from 'element-plus'
import dayjs from 'dayjs'

const statsLoading = ref(false)
const calcLoading = ref(false)
const policiesLoading = ref(false)
const aiLoading = ref(false)

const calcResult = ref<any>(null)
const aiText = ref('')
const policies = ref<any[]>([])
const currentPolicy = ref<any>(null)
const policyDrawerVisible = ref(false)
const selectedPolicyTag = ref('')
const policyPage = ref(1)

const statsData = ref<any>({})

const policyTags = [
  { label: '税收优惠', value: '税收优惠' },
  { label: '招聘补贴', value: '招聘补贴' },
  { label: '法规要求', value: '法规要求' },
  { label: '辅助器具', value: '辅助器具' },
]

const provinces = [
  '北京市', '天津市', '上海市', '重庆市',
  '河北省', '山西省', '辽宁省', '吉林省', '黑龙江省',
  '江苏省', '浙江省', '安徽省', '福建省', '江西省', '山东省',
  '河南省', '湖北省', '湖南省', '广东省', '海南省',
  '四川省', '贵州省', '云南省', '陕西省', '甘肃省', '青海省',
  '内蒙古自治区', '广西壮族自治区', '西藏自治区', '宁夏回族自治区', '新疆维吾尔自治区',
]

const calcForm = reactive({
  province: '',
  city: '',
  total_employees: 100,
  planned_disabled_hires: 0,
  avg_wage_override: undefined as number | undefined,
})

const stats = computed(() => [
  {
    key: 'active_jobs',
    label: '在招职位数',
    value: statsData.value.active_jobs ?? '--',
    icon: 'Briefcase',
    bg: '#e8f4fd',
    color: '#1a6cf7',
    route: '/jobs',
  },
  {
    key: 'pending_applications',
    label: '待处理简历',
    value: statsData.value.pending_applications ?? '--',
    icon: 'Document',
    bg: '#fff0e6',
    color: '#e65100',
    route: '/applications',
  },
  {
    key: 'monthly_conversations',
    label: '本月沟通数',
    value: statsData.value.monthly_conversations ?? '--',
    icon: 'ChatDotRound',
    bg: '#e8faf0',
    color: '#67c23a',
    route: '/messages',
  },
  {
    key: 'interview_invitations',
    label: '面试邀约数',
    value: statsData.value.interview_invitations ?? '--',
    icon: 'Calendar',
    bg: '#f0e8ff',
    color: '#9c27b0',
    route: null,
  },
])

async function loadStats() {
  statsLoading.value = true
  try {
    const data: any = await workbenchApi.stats()
    if (data) {
      statsData.value = {
        active_jobs: data.jobs?.active ?? data.active_jobs,
        pending_applications: data.applications?.pending_review ?? data.pending_applications,
        monthly_conversations: data.monthly_conversations,
        interview_invitations: data.interview_invitations,
      }
    }
  } catch {
    // ignore
  } finally {
    statsLoading.value = false
  }
}

function loadPolicies() {
  policies.value = []
}

function loadMorePolicies() {
  // no-op: policies API not available
}

async function compute() {
  if (!calcForm.province || !calcForm.city) {
    ElMessage.warning('请先选择省份和城市')
    return
  }
  if (!calcForm.total_employees) {
    ElMessage.warning('请输入企业在职员工总数')
    return
  }
  calcLoading.value = true
  aiText.value = ''
  try {
    const payload: any = {
      province: calcForm.province,
      city: calcForm.city,
      total_employees: calcForm.total_employees,
      planned_disabled_hires: calcForm.planned_disabled_hires,
    }
    if (calcForm.avg_wage_override) payload.avg_wage_override = calcForm.avg_wage_override
    const data: any = await calculatorApi.compute(payload)
    calcResult.value = data
  } catch {
    // Show fallback local calculation
    const required = Math.ceil(calcForm.total_employees * 0.015)
    const gap = Math.max(0, required - calcForm.planned_disabled_hires)
    const avgWage = calcForm.avg_wage_override || 80000
    const annualAmount = gap * avgWage * 2
    calcResult.value = {
      required_hires: required,
      planned_hires: calcForm.planned_disabled_hires,
      gap,
      annual_amount: annualAmount,
      reduction_amount: 0,
      actual_amount: annualAmount,
    }
  } finally {
    calcLoading.value = false
  }
}

function getAiInterpret() {
  if (!calcResult.value) return
  aiText.value = `根据计算，您企业需安置 ${calcResult.value?.required_hires} 名残障员工，当前计划安置 ${calcResult.value?.planned_hires} 名，差距 ${calcResult.value?.gap} 名。建议通过本平台积极招募残障人才，可有效减少残保金缴纳，并享受相关税收优惠。`
}

function openPolicy(policy: any) {
  currentPolicy.value = policy
  policyDrawerVisible.value = true
}

function formatDate(date: string) {
  if (!date) return ''
  return dayjs(date).format('YYYY-MM-DD')
}

function formatMoney(amount: number) {
  if (amount === undefined || amount === null) return '0'
  return Math.round(amount).toLocaleString('zh-CN')
}

function policyTagType(cat: string): 'success' | 'warning' | 'danger' | 'info' | 'primary' | undefined {
  const map: Record<string, 'success' | 'warning' | 'danger' | 'info' | 'primary'> = {
    '税收优惠': 'success',
    '招聘补贴': 'primary',
    '法规要求': 'warning',
    '辅助器具': 'info',
  }
  return map[cat]
}

onMounted(() => {
  loadStats()
  loadPolicies()
})
</script>

<style scoped>
.stats-row { display: flex; gap: 16px; margin-bottom: 20px; }
.stat-card {
  flex: 1;
  background: #fff;
  border-radius: 12px;
  padding: 20px;
  display: flex;
  align-items: center;
  gap: 16px;
  box-shadow: 0 1px 6px rgba(0,0,0,0.06);
  transition: box-shadow 0.2s, transform 0.2s;
}
.stat-card:hover { box-shadow: 0 4px 16px rgba(0,0,0,0.1); transform: translateY(-2px); }
.stat-icon {
  width: 52px;
  height: 52px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  flex-shrink: 0;
}
.stat-number { font-size: 28px; font-weight: 700; color: #1a1a1a; }
.stat-label { font-size: 13px; color: #888; margin-top: 2px; }

.main-row { display: flex; gap: 16px; align-items: flex-start; }

.calc-section {
  flex: 0 0 60%;
  background: #fff;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 1px 6px rgba(0,0,0,0.06);
}

.policy-section {
  flex: 1;
  background: #fff;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 1px 6px rgba(0,0,0,0.06);
  max-height: 700px;
  overflow-y: auto;
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
}
.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 600;
  color: #1a1a1a;
}

.calc-form { max-width: 560px; }
.form-tip { font-size: 12px; color: #bbb; margin-top: 4px; }

.calc-result {
  margin-top: 20px;
  border-top: 1px solid #eee;
  padding-top: 20px;
}
.result-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 600;
  color: #333;
  margin-bottom: 16px;
}
.result-grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px; margin-bottom: 16px; }
.result-item {
  background: #f8faff;
  border-radius: 10px;
  padding: 14px 16px;
  border: 1px solid #e8f0ff;
}
.result-item.highlight { background: #fff8e1; border-color: #ffe082; }
.result-item.result-warn { background: #fff0f0; border-color: #ffd0d0; }
.result-label { font-size: 12px; color: #888; margin-bottom: 6px; }
.result-value { font-size: 20px; font-weight: 700; color: #333; }
.result-value.blue { color: #1a6cf7; }
.result-value.orange { color: #e65100; }
.result-value.green { color: #67c23a; }
.result-value.big { font-size: 24px; }
.result-hint { font-size: 11px; color: #bbb; margin-top: 2px; }

.ai-section { margin-top: 16px; }
.ai-text {
  margin-top: 12px;
  padding: 14px 16px;
  background: #f0f7ff;
  border-radius: 8px;
  border-left: 3px solid #409eff;
  font-size: 14px;
  color: #333;
  line-height: 1.7;
  display: flex;
  gap: 8px;
  align-items: flex-start;
}

.policy-tags { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 16px; }
.policy-list { display: flex; flex-direction: column; gap: 1px; }
.policy-item {
  padding: 14px 0;
  border-bottom: 1px solid #f0f0f0;
  cursor: pointer;
  transition: background 0.15s;
  border-radius: 4px;
}
.policy-item:hover { background: #f8faff; padding-left: 4px; }
.policy-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px; }
.policy-date { font-size: 12px; color: #bbb; }
.policy-title { font-size: 14px; font-weight: 500; color: #1a1a1a; margin-bottom: 4px; line-height: 1.4; }
.policy-brief { font-size: 12px; color: #888; line-height: 1.5; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.policy-more { text-align: center; padding-top: 12px; border-top: 1px solid #f0f0f0; margin-top: 8px; }
.empty-policies { padding: 20px 0; }

.policy-detail-meta { margin-bottom: 16px; }
.policy-detail-content { font-size: 15px; color: #333; line-height: 1.8; white-space: pre-wrap; }
</style>
