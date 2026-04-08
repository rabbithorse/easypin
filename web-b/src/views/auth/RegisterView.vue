<template>
  <div>
    <h2 class="form-title">企业注册</h2>
    <p class="form-sub">创建企业账号，开始招募残障人才</p>

    <el-steps :active="currentStep" finish-status="success" style="margin: 20px 0;">
      <el-step title="账号信息" />
      <el-step title="企业信息" />
      <el-step title="无障碍设施" />
    </el-steps>

    <!-- Step 1: Account Info -->
    <el-form v-show="currentStep === 0" ref="step1Ref" :model="form" :rules="step1Rules" label-position="top">
      <el-form-item label="联系人姓名" prop="contact_name">
        <el-input v-model="form.contact_name" placeholder="请输入联系人姓名" size="large" />
      </el-form-item>
      <el-form-item label="手机号码" prop="phone">
        <el-input v-model="form.phone" placeholder="请输入手机号" size="large" maxlength="11" />
      </el-form-item>
      <el-form-item label="登录密码" prop="password">
        <el-input v-model="form.password" type="password" placeholder="至少6位，包含字母和数字" size="large" show-password />
      </el-form-item>
      <el-form-item label="确认密码" prop="confirm_password">
        <el-input v-model="form.confirm_password" type="password" placeholder="再次输入密码" size="large" show-password />
      </el-form-item>
      <el-form-item label="短信验证码" prop="sms_code">
        <div style="display:flex; gap:8px; width:100%;">
          <el-input v-model="form.sms_code" placeholder="请输入验证码" size="large" style="flex:1;" />
          <el-button size="large" :disabled="smsCountdown > 0" @click="sendSms">
            {{ smsCountdown > 0 ? `${smsCountdown}s后重试` : '获取验证码' }}
          </el-button>
        </div>
      </el-form-item>
    </el-form>

    <!-- Step 2: Company Info -->
    <el-form v-show="currentStep === 1" ref="step2Ref" :model="form" :rules="step2Rules" label-position="top">
      <el-form-item label="企业名称" prop="company_name">
        <el-input v-model="form.company_name" placeholder="请输入工商注册全称" size="large" />
      </el-form-item>
      <el-form-item label="统一社会信用代码" prop="credit_code">
        <el-input v-model="form.credit_code" placeholder="18位统一社会信用代码" size="large" maxlength="18" />
      </el-form-item>
      <el-form-item label="营业执照" prop="license_url">
        <el-upload
          class="license-upload"
          :show-file-list="false"
          :before-upload="beforeLicenseUpload"
          :http-request="uploadLicense"
          accept="image/*,.pdf"
        >
          <div v-if="licensePreview" class="license-preview">
            <img v-if="licensePreview.startsWith('data:image')" :src="licensePreview" style="max-width:100%; max-height:160px; border-radius:8px;" />
            <div v-else class="license-pdf">
              <el-icon style="font-size:40px; color:#409eff;"><Document /></el-icon>
              <span>营业执照已上传</span>
            </div>
            <el-button size="small" type="danger" @click.stop="licensePreview = ''; form.license_url = ''">删除</el-button>
          </div>
          <div v-else class="upload-placeholder">
            <el-icon class="upload-icon"><Upload /></el-icon>
            <div>点击上传营业执照</div>
            <div class="upload-tip">支持 JPG、PNG、PDF，大小不超过10MB</div>
          </div>
        </el-upload>
      </el-form-item>
      <el-form-item label="成立日期" prop="founded_date">
        <el-date-picker
          v-model="form.founded_date"
          type="date"
          placeholder="选择成立日期"
          size="large"
          style="width:100%;"
          :disabled-date="(d: Date) => d > new Date()"
        />
      </el-form-item>
      <el-form-item label="企业简介" prop="description">
        <el-input
          v-model="form.description"
          type="textarea"
          :rows="4"
          placeholder="请介绍企业主要业务、文化氛围等（100-500字）"
          maxlength="500"
          show-word-limit
        />
      </el-form-item>
    </el-form>

    <!-- Step 3: Accessibility Facilities -->
    <div v-show="currentStep === 2">
      <el-alert type="info" show-icon :closable="false" style="margin-bottom: 20px;">
        <template #title>
          完善无障碍设施信息可提升企业可信度评分，并向残障求职者展示您的包容文化
        </template>
      </el-alert>
      <AccessibilityFacilitySelector v-model="form.accessibility_facilities" category="all" />
    </div>

    <!-- Navigation Buttons -->
    <div class="step-actions">
      <el-button v-if="currentStep > 0" @click="currentStep--" size="large">上一步</el-button>
      <el-button
        v-if="currentStep < 2"
        type="primary"
        @click="nextStep"
        size="large"
      >
        下一步
      </el-button>
      <el-button
        v-if="currentStep === 2"
        type="primary"
        @click="handleRegister"
        :loading="loading"
        size="large"
      >
        完成注册
      </el-button>
      <el-button v-if="currentStep === 2" @click="handleRegister" :loading="loading" size="large" plain>
        跳过，先注册
      </el-button>
    </div>

    <div class="form-footer">
      已有账号？<router-link to="/login" class="link">立即登录</router-link>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useAuthStore } from '@/stores/auth'
import { useRouter } from 'vue-router'
import type { FormInstance } from 'element-plus'
import { ElMessage } from 'element-plus'
import AccessibilityFacilitySelector from '@/components/AccessibilityFacilitySelector.vue'

const authStore = useAuthStore()
const router = useRouter()

const currentStep = ref(0)
const loading = ref(false)
const smsCountdown = ref(0)
const licensePreview = ref('')

const step1Ref = ref<FormInstance>()
const step2Ref = ref<FormInstance>()

const form = reactive({
  contact_name: '',
  phone: '',
  password: '',
  confirm_password: '',
  sms_code: '',
  company_name: '',
  credit_code: '',
  license_url: '',
  founded_date: '',
  description: '',
  accessibility_facilities: [] as string[],
})

const step1Rules = {
  contact_name: [{ required: true, message: '请输入联系人姓名', trigger: 'blur' }],
  phone: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号', trigger: 'blur' },
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码至少6位', trigger: 'blur' },
  ],
  confirm_password: [
    { required: true, message: '请确认密码', trigger: 'blur' },
    {
      validator: (_: any, value: string, callback: Function) => {
        if (value !== form.password) {
          callback(new Error('两次密码不一致'))
        } else {
          callback()
        }
      },
      trigger: 'blur',
    },
  ],
}

const step2Rules = {
  company_name: [{ required: true, message: '请输入企业名称', trigger: 'blur' }],
  credit_code: [
    { required: true, message: '请输入统一社会信用代码', trigger: 'blur' },
    {
      validator: (_: any, value: string, callback: Function) => {
        if (!/^[0-9A-HJ-NP-RT-UW-Y]{18}$/.test(value)) {
          callback(new Error('请输入正确的18位统一社会信用代码'))
        } else {
          callback()
        }
      },
      trigger: 'blur',
    },
  ],
}

function sendSms() {
  if (!/^1[3-9]\d{9}$/.test(form.phone)) {
    ElMessage.warning('请先输入正确的手机号')
    return
  }
  smsCountdown.value = 60
  ElMessage.success('验证码已发送（演示模式）')
  const timer = setInterval(() => {
    smsCountdown.value--
    if (smsCountdown.value <= 0) clearInterval(timer)
  }, 1000)
}

function beforeLicenseUpload(file: File) {
  if (file.size > 10 * 1024 * 1024) {
    ElMessage.error('文件大小不能超过10MB')
    return false
  }
  return true
}

async function uploadLicense({ file }: { file: File }) {
  const reader = new FileReader()
  reader.onload = (e) => {
    if (file.type.startsWith('image/')) {
      licensePreview.value = e.target?.result as string
    } else {
      licensePreview.value = 'pdf'
    }
    form.license_url = 'uploaded'
  }
  reader.readAsDataURL(file)
}

async function nextStep() {
  if (currentStep.value === 0) {
    const valid = await step1Ref.value?.validate().catch(() => false)
    if (!valid) return
  } else if (currentStep.value === 1) {
    const valid = await step2Ref.value?.validate().catch(() => false)
    if (!valid) return
  }
  currentStep.value++
}

async function handleRegister() {
  loading.value = true
  try {
    const { authApi } = await import('@/api/auth')
    const data: any = await authApi.registerCompany({
      name: form.contact_name,
      phone: form.phone,
      password: form.password,
      company_name: form.company_name,
      credit_code: form.credit_code || undefined,
    })
    const token = data?.access_token || data?.token
    if (token) {
      authStore.token = token
      localStorage.setItem('token', token)
    }
    if (data?.user) {
      authStore.companyUser = data.user
      localStorage.setItem('companyUser', JSON.stringify(data.user))
    }
    if (data?.company) {
      authStore.company = data.company
      localStorage.setItem('company', JSON.stringify(data.company))
    }
    ElMessage.success('注册成功！正在跳转...')
    router.push('/workbench')
  } catch (e: any) {
    ElMessage.error(e?.message || '注册失败，请检查信息后重试')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.form-title { font-size: 22px; font-weight: 700; color: #1a1a1a; }
.form-sub { font-size: 13px; color: #888; margin-top: 6px; }
.upload-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border: 2px dashed #d9d9d9;
  border-radius: 8px;
  padding: 24px;
  width: 100%;
  cursor: pointer;
  transition: border-color 0.2s;
  color: #999;
  gap: 6px;
}
.upload-placeholder:hover { border-color: #409eff; color: #409eff; }
.upload-icon { font-size: 32px; }
.upload-tip { font-size: 12px; color: #bbb; }
.license-upload { width: 100%; }
:deep(.el-upload) { width: 100%; }
.license-preview {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}
.license-pdf {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 20px;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  color: #666;
}
.step-actions { display: flex; gap: 12px; justify-content: flex-end; margin-top: 24px; }
.form-footer { text-align: center; font-size: 14px; color: #666; margin-top: 20px; }
.link { color: #1a6cf7; text-decoration: none; font-weight: 500; }
.link:hover { text-decoration: underline; }
</style>
