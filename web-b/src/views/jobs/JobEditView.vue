<template>
  <div class="page-container">
    <div class="page-header">
      <h1 class="page-title">{{ isEdit ? '编辑职位' : '发布新职位' }}</h1>
      <div style="display:flex; gap:8px;">
        <el-button @click="$router.push('/jobs')">取消</el-button>
        <el-button type="primary" @click="handleSubmit" :loading="saving">
          {{ isEdit ? '保存修改' : '发布职位' }}
        </el-button>
      </div>
    </div>

    <div class="edit-layout">
      <!-- Form (left) -->
      <div class="form-area" v-loading="loading">
        <el-form ref="formRef" :model="form" :rules="rules" label-position="top">
          <!-- Section 1: 基本信息 -->
          <div class="form-section">
            <div class="section-title">基本信息</div>
            <el-form-item label="职位名称" prop="title">
              <el-input v-model="form.title" placeholder="请输入职位名称，如：前端工程师" maxlength="50" show-word-limit />
            </el-form-item>

            <el-form-item label="薪资范围">
              <div class="salary-row">
                <el-checkbox v-model="form.salary_negotiable" @change="onNegotiableChange">薪资面议</el-checkbox>
                <template v-if="!form.salary_negotiable">
                  <el-input-number
                    v-model="form.salary_min"
                    :min="0"
                    :max="form.salary_max || 100000"
                    placeholder="最低"
                    style="width: 140px;"
                  />
                  <span style="color: #888;">~</span>
                  <el-input-number
                    v-model="form.salary_max"
                    :min="form.salary_min || 0"
                    :max="200000"
                    placeholder="最高"
                    style="width: 140px;"
                  />
                  <span style="color: #888;">元/月</span>
                </template>
              </div>
            </el-form-item>

            <div style="display:flex; gap:16px;">
              <el-form-item label="工作城市" prop="city" style="flex:1;" :required="!form.remote_ok">
                <el-input v-model="form.city" :placeholder="form.remote_ok ? '如：北京市（远程可填居家）' : '如：北京市'" />
              </el-form-item>
              <el-form-item label="支持远程" style="width: 120px;">
                <el-switch v-model="form.remote_ok" />
              </el-form-item>
            </div>

            <el-form-item label="职位描述" prop="description">
              <el-input
                v-model="form.description"
                type="textarea"
                :rows="8"
                placeholder="请详细描述职位职责、工作内容等（支持 Markdown 格式）"
                maxlength="5000"
                show-word-limit
              />
              <div class="input-tip">支持 Markdown 格式，建议 100-500 字</div>
            </el-form-item>
          </div>

          <!-- Section 2: 招聘要求 -->
          <div class="form-section">
            <div class="section-title">招聘要求</div>
            <div style="display:flex; gap:16px;">
              <el-form-item label="学历要求" style="flex:1;">
                <el-select v-model="form.education_req" style="width:100%;">
                  <el-option label="不限" value="ANY" />
                  <el-option label="高中/中专" value="HIGH_SCHOOL" />
                  <el-option label="大专" value="COLLEGE" />
                  <el-option label="本科" value="BACHELOR" />
                  <el-option label="研究生及以上" value="MASTER" />
                </el-select>
              </el-form-item>
              <el-form-item label="工作经验" style="flex:1;">
                <el-select v-model="form.experience_req" style="width:100%;">
                  <el-option label="不限" value="ANY" />
                  <el-option label="应届生" value="FRESH" />
                  <el-option label="1年以下" value="LESS_1" />
                  <el-option label="1-3年" value="1_3" />
                  <el-option label="3-5年" value="3_5" />
                  <el-option label="5年以上" value="5_PLUS" />
                </el-select>
              </el-form-item>
            </div>

            <el-form-item label="技能要求">
              <div class="tag-input-area">
                <el-tag
                  v-for="(skill, idx) in form.skills"
                  :key="idx"
                  closable
                  @close="removeSkill(idx)"
                  style="margin: 4px;"
                >
                  {{ skill }}
                </el-tag>
                <el-input
                  v-if="skillInputVisible"
                  ref="skillInputRef"
                  v-model="skillInputVal"
                  size="small"
                  style="width: 120px; margin: 4px;"
                  @keyup.enter="addSkill"
                  @blur="addSkill"
                />
                <el-button
                  v-else
                  size="small"
                  @click="showSkillInput"
                  style="margin: 4px;"
                >
                  + 添加技能
                </el-button>
              </div>
              <div class="input-tip">按 Enter 确认添加</div>
            </el-form-item>
          </div>

          <!-- Section 3: 残障适配 -->
          <div class="form-section disability-section">
            <div class="section-title">
              残障适配条件
              <el-tag type="danger" size="small" style="margin-left: 8px;">重要</el-tag>
            </div>
            <el-alert type="info" show-icon :closable="false" style="margin-bottom: 16px;">
              <template #title>选择更多类型将扩大候选人范围，平台将优先向符合条件的求职者推荐此职位</template>
            </el-alert>

            <el-form-item label="适合的残障类型">
              <div>
                <el-checkbox v-model="selectAllDisability" @change="(v) => toggleAllDisability(v as boolean)" style="margin-bottom: 8px;">
                  <b>全部类型</b>
                </el-checkbox>
                <div class="checkbox-row">
                  <el-checkbox-group v-model="form.disability_types" @change="updateSelectAll">
                    <el-checkbox
                      v-for="type in disabilityTypes"
                      :key="type.value"
                      :label="type.value"
                      border
                      style="margin: 4px;"
                    >
                      {{ type.label }}
                    </el-checkbox>
                  </el-checkbox-group>
                </div>
              </div>
            </el-form-item>

            <el-form-item label="残障等级要求">
              <div class="checkbox-row">
                <el-checkbox v-model="form.disability_level_any" border style="margin: 4px;" @change="(v) => { if(v as boolean) form.disability_levels = [] }">
                  不限等级
                </el-checkbox>
                <el-checkbox-group v-model="form.disability_levels" :disabled="form.disability_level_any">
                <el-checkbox
                  v-for="lvl in [1,2,3,4]"
                  :key="lvl"
                  :label="lvl"
                  border
                  style="margin: 4px;"
                >
                  {{ lvl }}级
                </el-checkbox>
                </el-checkbox-group>
              </div>
            </el-form-item>
          </div>

          <!-- Section 4: 无障碍支持 -->
          <div class="form-section">
            <div class="section-title">无障碍支持</div>
            <p class="section-desc">以下为企业现有设施，可勾选本岗位实际提供的支持</p>
            <AccessibilityFacilitySelector v-model="form.job_facilities" category="all" />
          </div>
        </el-form>
      </div>

      <!-- Preview (right) -->
      <div class="preview-area">
        <div class="preview-card">
          <div class="preview-header">实时预览</div>
          <div class="preview-content">
            <div class="preview-title">{{ form.title || '职位名称' }}</div>
            <div class="preview-salary">
              <span v-if="form.salary_negotiable" style="color: #e65100; font-weight:600;">薪资面议</span>
              <span v-else-if="form.salary_min || form.salary_max" style="color: #e65100; font-weight:600;">
                {{ formatSalary(form.salary_min, form.salary_max) }}
              </span>
              <span v-else style="color: #bbb;">薪资待定</span>
            </div>
            <div class="preview-meta">
              <span v-if="form.city">📍 {{ form.city }}</span>
              <span v-if="form.remote_ok" style="color: #409eff;">🏠 支持远程</span>
              <span v-if="form.education_req && form.education_req !== 'ANY'">🎓 {{ eduLabel(form.education_req) }}</span>
              <span v-if="form.experience_req && form.experience_req !== 'ANY'">💼 {{ expLabel(form.experience_req) }}</span>
            </div>

            <div class="preview-tags" v-if="form.disability_types.length > 0 || selectAllDisability">
              <div style="font-size: 12px; color: #888; margin-bottom: 4px;">适合残障类型：</div>
              <el-tag v-if="selectAllDisability" size="small">全部类型</el-tag>
              <el-tag v-else v-for="t in form.disability_types" :key="t" size="small" style="margin: 2px;">
                {{ disabilityTypes.find(d => d.value === t)?.label || t }}
              </el-tag>
            </div>

            <div class="preview-desc" v-if="form.description">
              <div style="font-size: 12px; color: #888; margin-bottom: 4px;">职位描述：</div>
              <div style="font-size: 13px; color: #555; line-height: 1.6; white-space: pre-wrap;">{{ form.description.slice(0, 200) }}{{ form.description.length > 200 ? '...' : '' }}</div>
            </div>

            <div class="preview-skills" v-if="form.skills.length > 0">
              <div style="font-size: 12px; color: #888; margin-bottom: 4px;">技能要求：</div>
              <el-tag v-for="s in form.skills" :key="s" type="info" size="small" style="margin: 2px;">{{ s }}</el-tag>
            </div>

            <div class="preview-facilities" v-if="form.job_facilities.length > 0">
              <div style="font-size: 12px; color: #888; margin-bottom: 4px;">无障碍支持：</div>
              <div style="font-size: 12px; color: #67c23a;">✓ {{ form.job_facilities.length }} 项无障碍设施</div>
            </div>
          </div>
          <div class="preview-tip">以上为求职者看到的职位卡片预览</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router'
import { jobsApi } from '@/api/jobs'
import { companyApi } from '@/api/company'
import { ElMessage } from 'element-plus'
import AccessibilityFacilitySelector from '@/components/AccessibilityFacilitySelector.vue'
import type { FormInstance } from 'element-plus'

const route = useRoute()
const router = useRouter()

const isEdit = computed(() => !!route.params.id)
const jobId = computed(() => route.params.id as string)

const loading = ref(false)
const saving = ref(false)
const formRef = ref<FormInstance>()
const skillInputVisible = ref(false)
const skillInputVal = ref('')
const skillInputRef = ref<any>(null)
const selectAllDisability = ref(false)

const disabilityTypes = [
  { value: 'LIMB', label: '肢体' },
  { value: 'VISUAL', label: '视力' },
  { value: 'HEARING', label: '听力' },
  { value: 'SPEECH', label: '言语' },
  { value: 'INTELLECTUAL', label: '智力' },
  { value: 'MENTAL', label: '精神' },
]

const form = reactive({
  title: '',
  salary_min: 0,
  salary_max: 0,
  salary_negotiable: false,
  city: '',
  remote_ok: false,
  description: '',
  education_req: 'ANY',
  experience_req: 'ANY',
  skills: [] as string[],
  disability_types: [] as string[],
  disability_level_any: true,
  disability_levels: [] as number[],
  job_facilities: [] as string[],
})

const rules = {
  title: [{ required: true, message: '请输入职位名称', trigger: 'blur' }],
  city: [
    {
      validator: (rule: any, value: string, callback: any) => {
        // 非远程职位必须填城市；远程职位可填"居家"或具体城市
        if (!form.remote_ok && (!value || !value.trim())) {
          callback(new Error('请输入工作城市'))
        } else {
          callback()
        }
      },
      trigger: 'blur',
    },
  ],
  description: [
    { required: true, message: '请输入职位描述', trigger: 'blur' },
    { min: 50, message: '描述至少50个字', trigger: 'blur' },
  ],
}

function onNegotiableChange() {
  if (form.salary_negotiable) {
    form.salary_min = 0
    form.salary_max = 0
  }
}

function toggleAllDisability(val: boolean) {
  form.disability_types = val ? disabilityTypes.map(d => d.value) : []
}

function updateSelectAll() {
  selectAllDisability.value = form.disability_types.length === disabilityTypes.length
}

function showSkillInput() {
  skillInputVisible.value = true
  nextTick(() => skillInputRef.value?.focus())
}

function addSkill() {
  const val = skillInputVal.value.trim()
  if (val && !form.skills.includes(val)) {
    form.skills.push(val)
  }
  skillInputVal.value = ''
  skillInputVisible.value = false
}

function removeSkill(idx: number) {
  form.skills.splice(idx, 1)
}

function formatSalary(min: number, max: number) {
  const fmt = (n: number) => n >= 1000 ? `${(n / 1000).toFixed(0)}k` : `${n}`
  if (!min && !max) return '面议'
  if (!max) return `${fmt(min)}+`
  return `${fmt(min)}-${fmt(max)}`
}

const eduMap: Record<string, string> = { ANY: '不限', JUNIOR_HIGH: '初中', HIGH_SCHOOL: '高中', COLLEGE: '大专', BACHELOR: '本科', MASTER: '研究生' }
const expMap: Record<string, string> = { ANY: '不限', FRESH: '应届', LESS_1: '1年以下', '1_3': '1-3年', '3_5': '3-5年', '5_PLUS': '5年以上' }
function eduLabel(v: string) { return eduMap[v] || v }
function expLabel(v: string) { return expMap[v] || v }

async function loadJob() {
  if (!isEdit.value) return
  loading.value = true
  try {
    const data: any = await jobsApi.get(jobId.value)
    if (data) {
      Object.assign(form, {
        title: data.title || '',
        salary_min: data.salary_min || 0,
        salary_max: data.salary_max || 0,
        salary_negotiable: data.salary_negotiable || false,
        city: data.city || '',
        remote_ok: data.remote_ok || false,
        description: data.description || '',
        education_req: data.education_required || 'ANY',
        experience_req: data.experience_required || 'ANY',
        skills: data.skill_tags || [],
        disability_types: data.disability_types || [],
        disability_level_any: !data.disability_levels?.length,
        disability_levels: data.disability_levels || [],
        job_facilities: data.accessibility_support || [],
      })
      if (form.disability_types.length === disabilityTypes.length) {
        selectAllDisability.value = true
      }
    }
  } finally {
    loading.value = false
  }
}

async function loadCompanyFacilities() {
  if (isEdit.value) return
  try {
    const data: any = await companyApi.get()
    if (data?.accessibility_facilities) {
      const af = data.accessibility_facilities
      form.job_facilities = Array.isArray(af) ? af : Object.keys(af).filter(k => af[k])
    }
  } catch {
    // ignore
  }
}

async function handleSubmit() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  saving.value = true
  try {
    const payload: any = {
      title: form.title,
      salary_min: form.salary_negotiable ? null : (form.salary_min || null),
      salary_max: form.salary_negotiable ? null : (form.salary_max || null),
      salary_negotiable: form.salary_negotiable,
      city: form.city || null,
      remote_ok: form.remote_ok,
      description: form.description,
      education_required: form.education_req === 'ANY' ? null : form.education_req,
      experience_required: form.experience_req === 'ANY' ? null : form.experience_req,
      skill_tags: form.skills,
      disability_types: selectAllDisability.value ? disabilityTypes.map(d => d.value) : form.disability_types,
      disability_levels: form.disability_level_any ? [] : form.disability_levels,
      accessibility_support: form.job_facilities,
    }

    if (isEdit.value) {
      await jobsApi.update(jobId.value, payload)
      ElMessage.success('职位已更新')
    } else {
      await jobsApi.create(payload)
      ElMessage.success('职位已发布，等待审核')
    }
    router.push('/jobs')
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  loadJob()
  loadCompanyFacilities()
})
</script>

<style scoped>
.edit-layout { display: flex; gap: 20px; align-items: flex-start; }
.form-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0;
}
.preview-area { flex: 0 0 300px; position: sticky; top: 20px; }
.form-section {
  background: #fff;
  border-radius: 12px;
  padding: 24px;
  margin-bottom: 16px;
  box-shadow: 0 1px 6px rgba(0,0,0,0.06);
}
.section-title {
  font-size: 15px;
  font-weight: 600;
  color: #1a1a1a;
  margin-bottom: 20px;
  padding-bottom: 12px;
  border-bottom: 1px solid #f0f0f0;
  display: flex;
  align-items: center;
}
.section-desc { font-size: 13px; color: #888; margin-bottom: 16px; }
.disability-section { border: 1px solid #ffe082; }
.salary-row { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.tag-input-area { display: flex; flex-wrap: wrap; align-items: center; border: 1px solid #dcdfe6; border-radius: 6px; padding: 6px; min-height: 40px; }
.input-tip { font-size: 12px; color: #bbb; margin-top: 4px; }
.checkbox-row { display: flex; flex-wrap: wrap; }

.preview-card {
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 1px 6px rgba(0,0,0,0.08);
  overflow: hidden;
}
.preview-header {
  background: #1a6cf7;
  color: #fff;
  padding: 10px 16px;
  font-size: 13px;
  font-weight: 500;
}
.preview-content { padding: 16px; }
.preview-title { font-size: 18px; font-weight: 700; color: #1a1a1a; margin-bottom: 8px; }
.preview-salary { font-size: 16px; margin-bottom: 10px; }
.preview-meta { display: flex; flex-wrap: wrap; gap: 8px; font-size: 12px; color: #666; margin-bottom: 10px; }
.preview-tags { margin-bottom: 10px; }
.preview-desc { margin-bottom: 10px; padding: 10px; background: #f8faff; border-radius: 6px; }
.preview-skills { margin-bottom: 10px; }
.preview-facilities { margin-bottom: 10px; }
.preview-tip {
  padding: 8px 16px;
  background: #f5f7fa;
  font-size: 11px;
  color: #bbb;
  text-align: center;
}
</style>
