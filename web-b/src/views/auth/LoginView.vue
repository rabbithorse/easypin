<template>
  <div>
    <h2 class="form-title">企业账号登录</h2>
    <p class="form-sub">欢迎回来，请登录您的企业账号</p>

    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      @submit.prevent="handleLogin"
      style="margin-top: 28px;"
    >
      <el-form-item prop="phone">
        <el-input
          v-model="form.phone"
          placeholder="请输入手机号"
          size="large"
          maxlength="11"
        >
          <template #prefix><el-icon><Phone /></el-icon></template>
        </el-input>
      </el-form-item>

      <el-form-item prop="password">
        <el-input
          v-model="form.password"
          :type="showPassword ? 'text' : 'password'"
          placeholder="请输入密码"
          size="large"
          @keyup.enter="handleLogin"
        >
          <template #prefix><el-icon><Lock /></el-icon></template>
          <template #suffix>
            <el-icon style="cursor:pointer;" @click="showPassword = !showPassword">
              <View v-if="!showPassword" />
              <Hide v-else />
            </el-icon>
          </template>
        </el-input>
      </el-form-item>

      <div class="form-options">
        <el-checkbox v-model="rememberMe">记住我</el-checkbox>
        <span class="forgot-link">忘记密码？</span>
      </div>

      <el-alert v-if="errorMsg" :title="errorMsg" type="error" show-icon :closable="false" style="margin-bottom: 16px;" />

      <el-form-item>
        <el-button
          type="primary"
          size="large"
          style="width: 100%;"
          :loading="loading"
          @click="handleLogin"
        >
          登录
        </el-button>
      </el-form-item>
    </el-form>

    <div class="form-footer">
      还没有企业账号？
      <router-link to="/register" class="link">立即注册</router-link>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useAuthStore } from '@/stores/auth'
import { useRouter } from 'vue-router'
import type { FormInstance } from 'element-plus'

const authStore = useAuthStore()
const router = useRouter()

const formRef = ref<FormInstance>()
const loading = ref(false)
const showPassword = ref(false)
const rememberMe = ref(false)
const errorMsg = ref('')

const form = reactive({ phone: '', password: '' })

const rules = {
  phone: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号', trigger: 'blur' },
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码至少6位', trigger: 'blur' },
  ],
}

async function handleLogin() {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  loading.value = true
  errorMsg.value = ''
  try {
    await authStore.login(form.phone, form.password)
    router.push('/workbench')
  } catch (e: any) {
    errorMsg.value = e?.message || '登录失败，请检查手机号和密码'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.form-title { font-size: 24px; font-weight: 700; color: #1a1a1a; }
.form-sub { font-size: 14px; color: #888; margin-top: 8px; }
.form-options { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
.forgot-link { font-size: 13px; color: #1a6cf7; cursor: pointer; }
.form-footer { text-align: center; font-size: 14px; color: #666; margin-top: 20px; }
.link { color: #1a6cf7; text-decoration: none; font-weight: 500; }
.link:hover { text-decoration: underline; }
</style>
