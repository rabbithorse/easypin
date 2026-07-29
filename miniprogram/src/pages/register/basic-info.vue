<script setup lang="ts">
import { ref } from 'vue'
import { authApi } from '../../api/auth'
import { useAuthStore } from '../../stores/auth'

const authStore = useAuthStore()

const form = ref({
  phone: '',
  password: '',
  name: '',
  gender: '',
  age: '',
  education: '',
  school: '',
  disability_types: [] as string[],
  disability_level: '',
  id_card: '',
})
const certImage = ref('')
const loading = ref(false)
const errors = ref<Record<string, string>>({})
const scrollToId = ref('')

const genderOptions = [
  { label: '男', value: 'male' },
  { label: '女', value: 'female' },
]

const educationOptions = [
  { value: 'JUNIOR_HIGH', label: '初中' },
  { value: 'HIGH_SCHOOL', label: '高中/中专' },
  { value: 'COLLEGE', label: '大专' },
  { value: 'BACHELOR', label: '本科' },
  { value: 'MASTER', label: '研究生及以上' },
]
const educationIndex = ref(0)

const disabilityTypeOptions = [
  { value: 'LIMB', label: '肢体' },
  { value: 'VISUAL', label: '视力' },
  { value: 'HEARING', label: '听力' },
  { value: 'SPEECH', label: '言语' },
  { value: 'INTELLECTUAL', label: '智力' },
  { value: 'MENTAL', label: '精神' },
]
const disabilityLevelOptions = ['1级', '2级', '3级', '4级']
const levelIndex = ref(0)

const fieldOrder = ['phone', 'password', 'name', 'gender', 'age', 'education', 'disability_types', 'disability_level', 'id_card']

function toggleDisabilityType(type: string) {
  const idx = form.value.disability_types.indexOf(type)
  if (idx === -1) form.value.disability_types.push(type)
  else form.value.disability_types.splice(idx, 1)
  clearError('disability_types')
}

function chooseImage() {
  uni.chooseImage({
    count: 1,
    sizeType: ['compressed'],
    sourceType: ['album', 'camera'],
    success: (res) => { certImage.value = res.tempFilePaths[0] },
  })
}

function clearError(key: string) {
  delete errors.value[key]
}

function validate(): boolean {
  const e: Record<string, string> = {}
  if (!form.value.phone || !/^1[3-9]\d{9}$/.test(form.value.phone)) e.phone = '请输入正确的手机号'
  if (!form.value.password || form.value.password.length < 6) e.password = '密码至少6位'
  if (!form.value.name.trim()) e.name = '请输入姓名'
  if (!form.value.gender) e.gender = '请选择性别'
  if (!form.value.age || isNaN(Number(form.value.age)) || Number(form.value.age) < 16 || Number(form.value.age) > 80)
    e.age = '请输入有效年龄（16-80岁）'
  if (!form.value.education) e.education = '请选择学历'
  if (form.value.disability_types.length === 0) e.disability_types = '请至少选择一种残障类型'
  if (!form.value.disability_level) e.disability_level = '请选择残障等级'
  if (!form.value.id_card || !/^\d{17}[\dXx]$/.test(form.value.id_card)) e.id_card = '请输入正确的身份证号'
  errors.value = e
  if (Object.keys(e).length > 0) {
    const firstKey = fieldOrder.find(k => e[k])
    if (firstKey) scrollToId.value = 'field_' + firstKey
  }
  return Object.keys(e).length === 0
}

function onEducationChange(e: any) {
  educationIndex.value = e.detail.value
  form.value.education = educationOptions[educationIndex.value].value
  clearError('education')
}

function onLevelChange(e: any) {
  levelIndex.value = e.detail.value
  form.value.disability_level = disabilityLevelOptions[levelIndex.value]
  clearError('disability_level')
}

async function goNext() {
  if (!validate()) {
    uni.showToast({ title: '请完善信息', icon: 'none' })
    return
  }
  loading.value = true
  try {
    const res = await authApi.register({
      phone: form.value.phone,
      password: form.value.password,
      name: form.value.name,
    })
    authStore.setAuth(res)
    uni.setStorageSync('reg_basic', JSON.stringify({
      ...form.value,
      cert_image: certImage.value,
    }))
    uni.navigateTo({ url: '/pages/register/resume' })
  } catch (e: any) {
    uni.showToast({ title: e?.message || '注册失败，请重试', icon: 'none' })
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <view class="page">
    <view class="step-bar">
      <view v-for="n in 4" :key="n" class="step-item">
        <view class="step-circle" :class="{ active: n === 1, done: n < 1 }">
          <text>{{ n }}</text>
        </view>
        <text class="step-label" :class="{ active: n === 1 }">
          {{ ['基本信息','完善简历','补充信息','等待审核'][n-1] }}
        </text>
        <view v-if="n < 4" class="step-line" :class="{ done: n < 1 }" />
      </view>
    </view>

    <scroll-view scroll-y class="form-scroll" :scroll-into-view="scrollToId" :scroll-with-animation="true">
      <view class="form-body">

        <!-- Phone -->
        <view class="field-group" id="field_phone">
          <text class="field-label required">手机号</text>
          <view class="input-wrap" :class="{ error: errors.phone }">
            <input v-model="form.phone" class="field-input" type="text" placeholder="请输入手机号" placeholder-class="ph" maxlength="11" @input="clearError('phone')" />
          </view>
          <text v-if="errors.phone" class="err-txt">{{ errors.phone }}</text>
        </view>

        <!-- Password -->
        <view class="field-group" id="field_password">
          <text class="field-label required">密码</text>
          <view class="input-wrap" :class="{ error: errors.password }">
            <input v-model="form.password" class="field-input" password placeholder="请设置密码（至少6位）" placeholder-class="ph" @input="clearError('password')" />
          </view>
          <text v-if="errors.password" class="err-txt">{{ errors.password }}</text>
        </view>

        <!-- Name -->
        <view class="field-group" id="field_name">
          <text class="field-label required">姓名</text>
          <view class="input-wrap" :class="{ error: errors.name }">
            <input v-model="form.name" class="field-input" placeholder="请输入真实姓名" placeholder-class="ph" @input="clearError('name')" />
          </view>
          <text v-if="errors.name" class="err-txt">{{ errors.name }}</text>
        </view>

        <!-- Gender -->
        <view class="field-group" id="field_gender">
          <text class="field-label required">性别</text>
          <view class="radio-group" :class="{ error: errors.gender }">
            <view
              v-for="opt in genderOptions"
              :key="opt.value"
              class="radio-item"
              :class="{ selected: form.gender === opt.value }"
              @tap="form.gender = opt.value; clearError('gender')"
            >
              <view class="radio-dot" />
              <text>{{ opt.label }}</text>
            </view>
          </view>
          <text v-if="errors.gender" class="err-txt">{{ errors.gender }}</text>
        </view>

        <!-- Age -->
        <view class="field-group" id="field_age">
          <text class="field-label required">年龄</text>
          <view class="input-wrap" :class="{ error: errors.age }">
            <input v-model="form.age" class="field-input" type="number" placeholder="请输入年龄" placeholder-class="ph" maxlength="3" @input="clearError('age')" />
          </view>
          <text v-if="errors.age" class="err-txt">{{ errors.age }}</text>
        </view>

        <!-- Education -->
        <view class="field-group" id="field_education">
          <text class="field-label required">学历</text>
          <picker mode="selector" :range="educationOptions" range-key="label" :value="educationIndex" @change="onEducationChange">
            <view class="picker-wrap" :class="{ error: errors.education }">
              <text :class="form.education ? 'picker-val' : 'ph'">{{ form.education ? educationOptions[educationIndex].label : '请选择学历' }}</text>
              <text class="picker-arrow">›</text>
            </view>
          </picker>
          <text v-if="errors.education" class="err-txt">{{ errors.education }}</text>
        </view>

        <!-- School -->
        <view class="field-group">
          <text class="field-label">毕业院校</text>
          <view class="input-wrap">
            <input v-model="form.school" class="field-input" placeholder="请输入毕业院校（选填）" placeholder-class="ph" />
          </view>
        </view>

        <!-- Disability types -->
        <view class="field-group" id="field_disability_types">
          <text class="field-label required">残障类型</text>
          <text class="field-hint">可多选</text>
          <view class="checkbox-grid" :class="{ error: errors.disability_types }">
            <view
              v-for="type in disabilityTypeOptions"
              :key="type.value"
              class="checkbox-item"
              :class="{ selected: form.disability_types.includes(type.value) }"
              @tap="toggleDisabilityType(type.value)"
            >
              <view class="checkbox-icon">
                <text v-if="form.disability_types.includes(type.value)">✓</text>
              </view>
              <text>{{ type.label }}</text>
            </view>
          </view>
          <text v-if="errors.disability_types" class="err-txt">{{ errors.disability_types }}</text>
        </view>

        <!-- Disability level -->
        <view class="field-group" id="field_disability_level">
          <text class="field-label required">残疾等级</text>
          <picker mode="selector" :range="disabilityLevelOptions" :value="levelIndex" @change="onLevelChange">
            <view class="picker-wrap" :class="{ error: errors.disability_level }">
              <text :class="form.disability_level ? 'picker-val' : 'ph'">{{ form.disability_level || '请选择残疾等级' }}</text>
              <text class="picker-arrow">›</text>
            </view>
          </picker>
          <text v-if="errors.disability_level" class="err-txt">{{ errors.disability_level }}</text>
        </view>

        <!-- ID Card -->
        <view class="field-group" id="field_id_card">
          <text class="field-label required">身份证号</text>
          <view class="input-wrap" :class="{ error: errors.id_card }">
            <input v-model="form.id_card" class="field-input" placeholder="请输入身份证号" placeholder-class="ph" maxlength="18" @input="clearError('id_card')" />
          </view>
          <text v-if="errors.id_card" class="err-txt">{{ errors.id_card }}</text>
        </view>

        <!-- Disability cert upload -->
        <view class="field-group">
          <text class="field-label">残疾证上传</text>
          <text class="field-hint">系统将自动识别证件信息</text>
          <view class="upload-area" @tap="chooseImage">
            <view v-if="certImage" class="cert-preview">
              <image :src="certImage" mode="aspectFit" class="cert-image" />
              <text class="change-text">点击更换</text>
            </view>
            <view v-else class="upload-placeholder">
              <text class="upload-text">点击上传残疾证照片</text>
              <text class="upload-hint">支持 JPG / PNG</text>
            </view>
          </view>
        </view>

      </view>
    </scroll-view>

    <view class="bottom-bar">
      <button class="btn-next" @tap="goNext">下一步</button>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.page { display: flex; flex-direction: column; height: 100vh; background: #F5F6FA; }

.step-bar {
  display: flex;
  justify-content: space-around;
  align-items: flex-start;
  background: #fff;
  padding: 24rpx 16rpx 16rpx;
}
.step-item { display: flex; flex-direction: column; align-items: center; flex: 1; position: relative; }
.step-circle {
  width: 56rpx; height: 56rpx; border-radius: 50%; background: #E5E5E5;
  display: flex; align-items: center; justify-content: center; margin-bottom: 8rpx;
  text { font-size: 24rpx; color: #999; font-weight: 600; }
  &.active { background: #4B7BEC; text { color: #fff; } }
  &.done { background: #20BF6B; text { color: #fff; } }
}
.step-label { font-size: 20rpx; color: #999; &.active { color: #4B7BEC; font-weight: 600; } }
.step-line {
  position: absolute; top: 28rpx; right: -50%; width: 100%; height: 2rpx;
  background: #E5E5E5; z-index: 0; &.done { background: #20BF6B; }
}

.form-scroll { flex: 1; }
.form-body { padding: 24rpx; }
.field-group { margin-bottom: 28rpx; }

.field-label {
  font-size: 28rpx; font-weight: 600; color: #333; display: block; margin-bottom: 12rpx;
  &.required::after { content: ' *'; color: #FC5C65; }
}
.field-hint { font-size: 22rpx; color: #999; display: block; margin-bottom: 12rpx; margin-top: -8rpx; }

.input-wrap {
  background: #fff; border: 2rpx solid #E5E5E5; border-radius: 12rpx; overflow: hidden;
  &.error { border-color: #FC5C65; }
}
.field-input { height: 88rpx; padding: 0 24rpx; font-size: 28rpx; color: #1a1a1a; width: 100%; }
.ph { color: #bbb; }
.err-txt { font-size: 22rpx; color: #FC5C65; display: block; margin-top: 8rpx; }

.radio-group {
  display: flex; gap: 16rpx;
  padding: 4rpx; border-radius: 12rpx;
  &.error { outline: 2rpx solid #FC5C65; }
}
.radio-item {
  flex: 1; height: 88rpx; border: 2rpx solid #E5E5E5; border-radius: 12rpx;
  background: #fff; display: flex; align-items: center; justify-content: center;
  gap: 12rpx; font-size: 28rpx; color: #666;
  &.selected { border-color: #4B7BEC; background: #EFF3FF; color: #4B7BEC;
    .radio-dot { background: #4B7BEC; border-color: #4B7BEC; &::after { opacity: 1; } }
  }
}
.radio-dot {
  width: 32rpx; height: 32rpx; border-radius: 50%; border: 4rpx solid #ccc;
  position: relative; display: flex; align-items: center; justify-content: center;
  &::after { content: ''; width: 14rpx; height: 14rpx; border-radius: 50%; background: #fff; opacity: 0; }
}

.picker-wrap {
  height: 88rpx; background: #fff; border: 2rpx solid #E5E5E5; border-radius: 12rpx;
  padding: 0 24rpx; display: flex; align-items: center; justify-content: space-between;
  &.error { border-color: #FC5C65; }
}
.picker-val { font-size: 28rpx; color: #1a1a1a; }
.picker-arrow { font-size: 32rpx; color: #ccc; transform: rotate(90deg); display: block; }

.checkbox-grid {
  display: flex; flex-wrap: wrap; gap: 16rpx;
  padding: 4rpx; border-radius: 12rpx;
  &.error { outline: 2rpx solid #FC5C65; }
}
.checkbox-item {
  height: 72rpx; padding: 0 24rpx; border: 2rpx solid #E5E5E5; border-radius: 12rpx;
  background: #fff; display: flex; align-items: center; gap: 10rpx; font-size: 26rpx; color: #666;
  &.selected { border-color: #4B7BEC; background: #EFF3FF; color: #4B7BEC;
    .checkbox-icon { background: #4B7BEC; border-color: #4B7BEC; }
  }
}
.checkbox-icon {
  width: 32rpx; height: 32rpx; border-radius: 6rpx; border: 2rpx solid #ccc;
  display: flex; align-items: center; justify-content: center;
  text { font-size: 20rpx; color: #fff; }
}

.upload-area {
  border: 2rpx dashed #ccc; border-radius: 16rpx; background: #FAFAFA;
  overflow: hidden; min-height: 200rpx; display: flex; align-items: center; justify-content: center;
}
.upload-placeholder { display: flex; flex-direction: column; align-items: center; padding: 40rpx; }
.upload-text { font-size: 28rpx; color: #555; margin-bottom: 8rpx; }
.upload-hint { font-size: 22rpx; color: #aaa; }
.cert-preview { width: 100%; padding: 16rpx; display: flex; flex-direction: column; align-items: center; }
.cert-image { width: 100%; height: 300rpx; border-radius: 8rpx; }
.change-text { font-size: 24rpx; color: #4B7BEC; margin-top: 12rpx; }

.bottom-bar { padding: 24rpx 32rpx; background: #fff; box-shadow: 0 -2rpx 12rpx rgba(0,0,0,0.06); }
.btn-next {
  width: 100%; height: 96rpx; background: #4B7BEC; color: #fff; border-radius: 16rpx;
  font-size: 32rpx; font-weight: 600; border: none;
  display: flex; align-items: center; justify-content: center;
}
</style>
