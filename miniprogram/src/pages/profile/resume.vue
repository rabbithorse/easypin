<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { profileApi } from '../../api/profile'

const profile = ref<any>(null)
const loading = ref(true)
const saving = ref(false)
const descSaving = ref(false)

// Edit states
const editingBasic = ref(false)
const basicForm = ref({
  name: '',
  age: '',
  city: '',
  work_domain: '',
  self_description: '',
})

const showExpForm = ref(false)
const editingExp = ref<any>({
  id: 0,
  company: '',
  position: '',
  start_date: '',
  end_date: '',
  is_current: false,
  description: '',
})

const showSkillInput = ref(false)
const newSkill = ref('')

const showCertForm = ref(false)
const certForm = ref({ id: 0, name: '', issuer: '', date: '' })

const completeness = computed(() => {
  if (!profile.value) return 0
  let score = 0
  const p = profile.value
  if (p.name) score += 15
  if (p.age) score += 5
  if (p.city) score += 5
  if (p.work_domain) score += 10
  if (p.self_description) score += 15
  if (p.work_experiences?.length > 0) score += 25
  if (p.skills?.length > 0) score += 15
  if (p.certificates?.length > 0) score += 10
  return Math.min(score, 100)
})

// Backend stores datetimes as UTC; keep only the date for picker display.
function toDateInput(iso?: string): string {
  return iso ? iso.slice(0, 10) : ''
}
function fromDateInput(s: string): string | null {
  // Parse as UTC so a date-only pick ("2026-07-29") survives a round-trip
  // without shifting a day in Beijing timezone.
  return s ? new Date(s + 'T00:00:00Z').toISOString() : null
}

async function loadProfile() {
  loading.value = true
  try {
    const res: any = await profileApi.get()
    const user = res.user || {}
    const resume = res.resume || {}
    const pref = res.preference || {}
    profile.value = {
      name: user.name || '',
      age: user.age ?? null,
      // city has no User column; mirror preference.city for display only
      city: pref.city || '',
      work_domain: '',
      self_description: resume.self_description || '',
      skills: resume.skills || [],
      certificates: resume.certificates || [],
      work_experiences: (resume.work_experiences || []).map((e: any) => ({
        id: e.id,
        company: e.company_name,
        position: e.position,
        start_date: toDateInput(e.start_date),
        end_date: toDateInput(e.end_date),
        is_current: e.is_current,
        description: e.description || '',
        domain: e.domain || '',
      })),
    }
    basicForm.value = {
      name: profile.value.name,
      age: profile.value.age ? String(profile.value.age) : '',
      city: profile.value.city,
      work_domain: profile.value.work_domain,
      self_description: profile.value.self_description,
    }
  } catch (_e) { } finally {
    loading.value = false
  }
}

async function saveBasic() {
  saving.value = true
  try {
    // Only send fields in BasicInfoUpdateRequest; age must be int or omitted.
    const payload: Record<string, any> = { name: basicForm.value.name }
    if (basicForm.value.age) payload.age = Number(basicForm.value.age)
    await profileApi.updateBasic(payload)
    Object.assign(profile.value, {
      name: basicForm.value.name,
      age: basicForm.value.age ? Number(basicForm.value.age) : null,
      // city / work_domain have no backend column; keep locally for this session
      city: basicForm.value.city,
      work_domain: basicForm.value.work_domain,
    })
    editingBasic.value = false
    uni.showToast({ title: '保存成功', icon: 'success' })
  } catch (_e) { } finally {
    saving.value = false
  }
}

// self_description belongs to the resume, not basic info.
async function saveDescription() {
  if (basicForm.value.self_description === profile.value?.self_description) return
  descSaving.value = true
  try {
    await profileApi.updateResume({ self_description: basicForm.value.self_description })
    profile.value.self_description = basicForm.value.self_description
  } catch (_e) { } finally {
    descSaving.value = false
  }
}

function openAddExp() {
  editingExp.value = {
    id: 0,
    company: '',
    position: '',
    start_date: '',
    end_date: '',
    is_current: false,
    description: '',
  }
  showExpForm.value = true
}

function editExp(exp: any) {
  editingExp.value = { ...exp }
  showExpForm.value = true
}

async function saveExp() {
  if (!editingExp.value.company || !editingExp.value.position) {
    uni.showToast({ title: '请填写公司和职位', icon: 'none' })
    return
  }
  // Map the form shape to WorkExperienceCreate (backend).
  const payload = {
    company_name: editingExp.value.company,
    position: editingExp.value.position,
    start_date: fromDateInput(editingExp.value.start_date) || new Date().toISOString(),
    end_date: editingExp.value.is_current ? null : (fromDateInput(editingExp.value.end_date) || null),
    is_current: editingExp.value.is_current,
    description: editingExp.value.description || null,
    domain: editingExp.value.domain || null,
  }
  saving.value = true
  try {
    if (editingExp.value.id) {
      await profileApi.updateWorkExperience(editingExp.value.id, payload)
    } else {
      await profileApi.addWorkExperience(payload)
    }
    await loadProfile()
    showExpForm.value = false
    uni.showToast({ title: '保存成功', icon: 'success' })
  } catch (_e) { } finally {
    saving.value = false
  }
}

async function deleteExp(id: any) {
  uni.showModal({
    title: '确认删除',
    content: '确定要删除这段工作经历？',
    success: async (res) => {
      if (res.confirm) {
        try {
          await profileApi.deleteWorkExperience(id)
          await loadProfile()
        } catch (_e) { }
      }
    },
  })
}

async function addSkill() {
  const skill = newSkill.value.trim()
  if (!skill) return
  const skills = [...(profile.value.skills || []), skill]
  try {
    await profileApi.updateResume({ skills })
    profile.value.skills = skills
    newSkill.value = ''
    showSkillInput.value = false
  } catch (_e) { }
}

async function removeSkill(skill: string) {
  const skills = (profile.value.skills || []).filter((s: string) => s !== skill)
  try {
    await profileApi.updateResume({ skills })
    profile.value.skills = skills
  } catch (_e) { }
}

async function saveCert() {
  if (!certForm.value.name || !certForm.value.issuer) {
    uni.showToast({ title: '请填写证书名称和颁发机构', icon: 'none' })
    return
  }
  const certs = [...(profile.value.certificates || []), { ...certForm.value, id: Date.now() }]
  try {
    await profileApi.updateResume({ certificates: certs })
    profile.value.certificates = certs
    showCertForm.value = false
    uni.showToast({ title: '添加成功', icon: 'success' })
  } catch (_e) { }
}

async function deleteCert(id: number) {
  const certs = (profile.value.certificates || []).filter((c: any) => c.id !== id)
  try {
    await profileApi.updateResume({ certificates: certs })
    profile.value.certificates = certs
  } catch (_e) { }
}

function onExpStartDateChange(e: any) { editingExp.value.start_date = e.detail.value }
function onExpEndDateChange(e: any) { editingExp.value.end_date = e.detail.value }
function onCertDateChange(e: any) { certForm.value.date = e.detail.value }

onMounted(() => loadProfile())
</script>

<template>
  <view class="page">
    <view v-if="loading" class="loading-state">
      <text>加载中...</text>
    </view>

    <scroll-view v-else scroll-y class="scroll-view">
      <!-- Completeness bar -->
      <view class="completeness-card">
        <view class="completeness-header">
          <text class="completeness-label">简历完善度</text>
          <text class="completeness-pct">{{ completeness }}%</text>
        </view>
        <view class="progress-track">
          <view class="progress-fill" :style="{ width: completeness + '%' }" />
        </view>
        <text class="completeness-tip">
          {{ completeness < 60 ? '完善简历可提高30%面试机会！' : completeness < 90 ? '继续完善，让HR更了解您' : '简历已很完善！' }}
        </text>
      </view>

      <!-- Basic info card -->
      <view class="section-card">
        <view class="section-header">
          <text class="section-title">基本信息</text>
          <text class="edit-btn" @tap="editingBasic = !editingBasic">
            {{ editingBasic ? '取消' : '编辑' }}
          </text>
        </view>
        <view v-if="!editingBasic" class="info-grid">
          <view class="info-item">
            <text class="info-label">姓名</text>
            <text class="info-value">{{ profile?.name || '未填写' }}</text>
          </view>
          <view class="info-item">
            <text class="info-label">年龄</text>
            <text class="info-value">{{ profile?.age ? profile.age + '岁' : '未填写' }}</text>
          </view>
          <view class="info-item">
            <text class="info-label">城市</text>
            <text class="info-value">{{ profile?.city || '未填写' }}</text>
          </view>
          <view class="info-item">
            <text class="info-label">求职方向</text>
            <text class="info-value">{{ profile?.work_domain || '未填写' }}</text>
          </view>
        </view>
        <view v-else class="edit-form">
          <view class="field-group">
            <text class="field-label">姓名</text>
            <view class="input-wrap">
              <input v-model="basicForm.name" class="field-input" placeholder="请输入姓名" placeholder-class="ph" />
            </view>
          </view>
          <view class="field-group">
            <text class="field-label">年龄</text>
            <view class="input-wrap">
              <input v-model="basicForm.age" class="field-input" type="number" placeholder="请输入年龄" placeholder-class="ph" />
            </view>
          </view>
          <view class="field-group">
            <text class="field-label">城市</text>
            <view class="input-wrap">
              <input v-model="basicForm.city" class="field-input" placeholder="如：北京" placeholder-class="ph" />
            </view>
          </view>
          <view class="field-group">
            <text class="field-label">求职方向</text>
            <view class="input-wrap">
              <input v-model="basicForm.work_domain" class="field-input" placeholder="如：客服、前端开发" placeholder-class="ph" />
            </view>
          </view>
          <button class="btn-save" :disabled="saving" @tap="saveBasic">
            {{ saving ? '保存中...' : '保存' }}
          </button>
        </view>
      </view>

      <!-- Self description -->
      <view class="section-card">
        <view class="section-header">
          <text class="section-title">个人简介</text>
        </view>
        <textarea
          v-model="basicForm.self_description"
          class="textarea-field"
          placeholder="介绍自己的优势和求职意向..."
          placeholder-class="ph"
          maxlength="500"
          auto-height
          @blur="saveDescription"
        />
        <text class="char-count">{{ basicForm.self_description.length }}/500</text>
      </view>

      <!-- Work experience -->
      <view class="section-card">
        <view class="section-header">
          <text class="section-title">工作经历</text>
          <text class="add-btn" @tap="openAddExp">+ 添加</text>
        </view>
        <view v-if="!profile?.work_experiences?.length" class="empty-section">
          <text>暂无工作经历，添加经历提升竞争力</text>
        </view>
        <view v-for="exp in (profile?.work_experiences || [])" :key="exp.id" class="exp-item">
          <view class="exp-header">
            <view>
              <text class="exp-company">{{ exp.company }}</text>
              <text class="exp-position">{{ exp.position }}</text>
              <text class="exp-dates">{{ exp.start_date }} - {{ exp.is_current ? '至今' : exp.end_date }}</text>
            </view>
            <view class="exp-actions">
              <text class="action-link edit" @tap="editExp(exp)">编辑</text>
              <text class="action-link del" @tap="deleteExp(exp.id)">删除</text>
            </view>
          </view>
          <text v-if="exp.description" class="exp-desc">{{ exp.description }}</text>
        </view>
      </view>

      <!-- Skills -->
      <view class="section-card">
        <view class="section-header">
          <text class="section-title">技能标签</text>
          <text class="add-btn" @tap="showSkillInput = !showSkillInput">+ 添加</text>
        </view>
        <view v-if="showSkillInput" class="skill-input-row">
          <view class="input-wrap flex1">
            <input
              v-model="newSkill"
              class="field-input"
              placeholder="输入技能名称"
              placeholder-class="ph"
              @confirm="addSkill"
            />
          </view>
          <button class="btn-add-skill" @tap="addSkill">添加</button>
        </view>
        <view class="skill-tags">
          <view v-for="skill in (profile?.skills || [])" :key="skill" class="skill-chip">
            <text>{{ skill }}</text>
            <text class="skill-del" @tap="removeSkill(skill)">✕</text>
          </view>
        </view>
        <view v-if="!profile?.skills?.length && !showSkillInput" class="empty-section">
          <text>添加技能标签，让HR更了解您的能力</text>
        </view>
      </view>

      <!-- Certificates -->
      <view class="section-card">
        <view class="section-header">
          <text class="section-title">证书奖项</text>
          <text class="add-btn" @tap="showCertForm = true">+ 添加</text>
        </view>
        <view v-if="!profile?.certificates?.length" class="empty-section">
          <text>添加证书可提升求职竞争力</text>
        </view>
        <view v-for="cert in (profile?.certificates || [])" :key="cert.id" class="cert-item">
          <view>
            <text class="cert-name">{{ cert.name }}</text>
            <text class="cert-meta">{{ cert.issuer }}{{ cert.date ? ' · ' + cert.date : '' }}</text>
          </view>
          <text class="action-link del" @tap="deleteCert(cert.id)">删除</text>
        </view>
      </view>

      <view class="bottom-spacer" />
    </scroll-view>

    <!-- Work experience form modal -->
    <view v-if="showExpForm" class="modal-overlay" @tap.self="showExpForm = false">
      <view class="modal-card">
        <view class="modal-header">
          <text class="modal-title">{{ editingExp.id ? '编辑工作经历' : '添加工作经历' }}</text>
          <text class="modal-close" @tap="showExpForm = false">✕</text>
        </view>
        <scroll-view scroll-y class="modal-body">
          <view class="field-group">
            <text class="field-label">公司名称 *</text>
            <view class="input-wrap">
              <input v-model="editingExp.company" class="field-input" placeholder="公司名称" placeholder-class="ph" />
            </view>
          </view>
          <view class="field-group">
            <text class="field-label">职位名称 *</text>
            <view class="input-wrap">
              <input v-model="editingExp.position" class="field-input" placeholder="职位名称" placeholder-class="ph" />
            </view>
          </view>
          <view class="field-group">
            <text class="field-label">开始时间</text>
            <picker mode="date" :value="editingExp.start_date" @change="onExpStartDateChange">
              <view class="picker-wrap">
                <text :class="editingExp.start_date ? 'picker-val' : 'ph'">{{ editingExp.start_date || '请选择' }}</text>
                <text class="picker-arrow">›</text>
              </view>
            </picker>
          </view>
          <view class="field-group">
            <view class="current-row">
              <text class="field-label">至今在职</text>
              <switch :checked="editingExp.is_current" @change="editingExp.is_current = $event.detail.value" color="#4B7BEC" />
            </view>
          </view>
          <view v-if="!editingExp.is_current" class="field-group">
            <text class="field-label">结束时间</text>
            <picker mode="date" :value="editingExp.end_date" @change="onExpEndDateChange">
              <view class="picker-wrap">
                <text :class="editingExp.end_date ? 'picker-val' : 'ph'">{{ editingExp.end_date || '请选择' }}</text>
                <text class="picker-arrow">›</text>
              </view>
            </picker>
          </view>
          <view class="field-group">
            <text class="field-label">工作描述</text>
            <textarea v-model="editingExp.description" class="textarea-field" placeholder="描述工作内容..." placeholder-class="ph" maxlength="500" />
          </view>
        </scroll-view>
        <view class="modal-footer">
          <button class="btn-modal-save" @tap="saveExp">保存</button>
        </view>
      </view>
    </view>

    <!-- Certificate form modal -->
    <view v-if="showCertForm" class="modal-overlay" @tap.self="showCertForm = false">
      <view class="modal-card">
        <view class="modal-header">
          <text class="modal-title">添加证书</text>
          <text class="modal-close" @tap="showCertForm = false">✕</text>
        </view>
        <view class="modal-body">
          <view class="field-group">
            <text class="field-label">证书名称 *</text>
            <view class="input-wrap">
              <input v-model="certForm.name" class="field-input" placeholder="如：普通话证书" placeholder-class="ph" />
            </view>
          </view>
          <view class="field-group">
            <text class="field-label">颁发机构 *</text>
            <view class="input-wrap">
              <input v-model="certForm.issuer" class="field-input" placeholder="颁发机构名称" placeholder-class="ph" />
            </view>
          </view>
          <view class="field-group">
            <text class="field-label">获得时间</text>
            <picker mode="date" :value="certForm.date" @change="onCertDateChange">
              <view class="picker-wrap">
                <text :class="certForm.date ? 'picker-val' : 'ph'">{{ certForm.date || '请选择（选填）' }}</text>
                <text class="picker-arrow">›</text>
              </view>
            </picker>
          </view>
        </view>
        <view class="modal-footer">
          <button class="btn-modal-save" @tap="saveCert">保存</button>
        </view>
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: #F5F6FA;
}

.loading-state {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  text { font-size: 28rpx; color: #999; }
}

.scroll-view { flex: 1; }

.completeness-card {
  background: linear-gradient(135deg, #4B7BEC, #6C8FFF);
  padding: 28rpx 32rpx;
  margin-bottom: 16rpx;
}

.completeness-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12rpx;
}

.completeness-label { font-size: 26rpx; color: rgba(255,255,255,0.9); }
.completeness-pct { font-size: 32rpx; font-weight: 700; color: #fff; }

.progress-track {
  height: 10rpx;
  background: rgba(255,255,255,0.3);
  border-radius: 5rpx;
  overflow: hidden;
  margin-bottom: 12rpx;
}

.progress-fill {
  height: 100%;
  background: #fff;
  border-radius: 5rpx;
  transition: width 0.5s;
}

.completeness-tip { font-size: 22rpx; color: rgba(255,255,255,0.75); display: block; }

.section-card {
  background: #fff;
  border-radius: 16rpx;
  padding: 24rpx 28rpx;
  margin: 0 16rpx 16rpx;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16rpx;
}

.section-title { font-size: 30rpx; font-weight: 700; color: #1a1a1a; }

.edit-btn, .add-btn {
  font-size: 26rpx;
  color: #4B7BEC;
  padding: 8rpx;
  min-height: 88rpx;
  display: flex;
  align-items: center;
}

.info-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16rpx;
}

.info-item {
  background: #F5F6FA;
  border-radius: 12rpx;
  padding: 16rpx 20rpx;
}

.info-label { font-size: 22rpx; color: #999; display: block; margin-bottom: 6rpx; }
.info-value { font-size: 28rpx; color: #1a1a1a; font-weight: 500; display: block; }

.edit-form { }

.field-group { margin-bottom: 20rpx; }

.field-label {
  font-size: 26rpx;
  font-weight: 600;
  color: #333;
  display: block;
  margin-bottom: 10rpx;
}

.input-wrap {
  border: 2rpx solid #E5E5E5;
  border-radius: 12rpx;
  background: #fff;
  overflow: hidden;
  &.flex1 { flex: 1; }
}

.field-input {
  height: 88rpx;
  padding: 0 24rpx;
  font-size: 28rpx;
  color: #1a1a1a;
  width: 100%;
}

.ph { color: #bbb; }

.btn-save {
  width: 100%;
  height: 88rpx;
  background: #4B7BEC;
  color: #fff;
  border-radius: 12rpx;
  font-size: 28rpx;
  font-weight: 600;
  border: none;
  margin-top: 8rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  &[disabled] { opacity: 0.6; }
}

.textarea-field {
  width: 100%;
  min-height: 160rpx;
  background: #F5F6FA;
  border: 2rpx solid #E5E5E5;
  border-radius: 12rpx;
  padding: 20rpx 24rpx;
  font-size: 28rpx;
  color: #1a1a1a;
  box-sizing: border-box;
  line-height: 1.6;
}

.char-count {
  font-size: 20rpx;
  color: #bbb;
  text-align: right;
  display: block;
  margin-top: 8rpx;
}

.empty-section {
  padding: 24rpx 0;
  text { font-size: 24rpx; color: #bbb; }
}

.exp-item {
  border-bottom: 1rpx solid #F0F0F0;
  padding: 16rpx 0;
  &:last-child { border-bottom: none; }
}

.exp-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.exp-company { font-size: 28rpx; font-weight: 600; color: #1a1a1a; display: block; }
.exp-position { font-size: 24rpx; color: #555; display: block; margin: 4rpx 0; }
.exp-dates { font-size: 22rpx; color: #999; display: block; }
.exp-desc { font-size: 24rpx; color: #666; margin-top: 8rpx; line-height: 1.6; display: block; }

.exp-actions { display: flex; gap: 8rpx; align-items: center; }

.action-link {
  font-size: 24rpx;
  padding: 8rpx 12rpx;
  min-height: 88rpx;
  display: flex;
  align-items: center;
  &.edit { color: #4B7BEC; }
  &.del { color: #FC5C65; }
}

.skill-input-row {
  display: flex;
  gap: 12rpx;
  margin-bottom: 16rpx;
  align-items: center;
}

.btn-add-skill {
  height: 88rpx;
  padding: 0 24rpx;
  background: #4B7BEC;
  color: #fff;
  border-radius: 12rpx;
  font-size: 26rpx;
  border: none;
  white-space: nowrap;
  display: flex;
  align-items: center;
  justify-content: center;
}

.skill-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
}

.skill-chip {
  height: 60rpx;
  padding: 0 20rpx;
  background: #EFF3FF;
  border-radius: 30rpx;
  display: flex;
  align-items: center;
  gap: 10rpx;
  text { font-size: 24rpx; color: #4B7BEC; }
}

.skill-del {
  font-size: 20rpx;
  color: #4B7BEC;
  opacity: 0.6;
  padding: 4rpx;
}

.cert-item {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 16rpx 0;
  border-bottom: 1rpx solid #F0F0F0;
  &:last-child { border-bottom: none; }
}

.cert-name { font-size: 28rpx; color: #1a1a1a; font-weight: 500; display: block; margin-bottom: 4rpx; }
.cert-meta { font-size: 22rpx; color: #999; display: block; }

.bottom-spacer { height: 40rpx; }

// Modals
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.5);
  z-index: 100;
  display: flex;
  align-items: flex-end;
}

.modal-card {
  width: 100%;
  background: #fff;
  border-radius: 24rpx 24rpx 0 0;
  max-height: 80vh;
  display: flex;
  flex-direction: column;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 24rpx 32rpx;
  border-bottom: 1rpx solid #eee;
}

.modal-title { font-size: 32rpx; font-weight: 600; }
.modal-close {
  font-size: 28rpx;
  color: #999;
  min-height: 88rpx;
  min-width: 88rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}

.modal-body { padding: 24rpx 32rpx; overflow-y: auto; flex: 1; }
.modal-footer {
  padding: 24rpx 32rpx;
  border-top: 1rpx solid #eee;
}

.btn-modal-save {
  width: 100%;
  height: 96rpx;
  background: #4B7BEC;
  color: #fff;
  border-radius: 16rpx;
  font-size: 30rpx;
  font-weight: 600;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
}

.picker-wrap {
  height: 88rpx;
  background: #fff;
  border: 2rpx solid #E5E5E5;
  border-radius: 12rpx;
  padding: 0 24rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.picker-val { font-size: 28rpx; color: #1a1a1a; }
.picker-arrow { font-size: 32rpx; color: #ccc; transform: rotate(90deg); display: block; }

.current-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 88rpx;
  .field-label { margin: 0; }
}
</style>
