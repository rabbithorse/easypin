<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import AccessibilityTag from '../../components/AccessibilityTag.vue'
import { jobsApi } from '../../api/jobs'
import { applicationsApi } from '../../api/applications'
import { conversationsApi } from '../../api/conversations'
import { useAccessibilityStore } from '../../stores/accessibility'
import { disabilityLabel, educationLabel } from '../../utils/labels'

const a11y = useAccessibilityStore()

const jobId = ref('')
const job = ref<any>(null)
const loading = ref(true)
const isFavorited = ref(false)
const applying = ref(false)

onLoad((options) => {
  if (options?.id) {
    jobId.value = options.id
    loadJobDetail(options.id)
  }
})

async function loadJobDetail(id: string) {
  loading.value = true
  try {
    const res = await jobsApi.detail(id)
    job.value = res
    isFavorited.value = (res as any).is_favorited || false
  } catch {
    uni.showToast({ title: '加载失败', icon: 'none' })
    setTimeout(() => uni.navigateBack(), 1500)
  } finally {
    loading.value = false
  }
}

function formatSalary(j: any): string {
  if (j.salary_negotiable) return '薪资面议'
  if (j.salary_min && j.salary_max)
    return `${j.salary_min / 1000}k - ${j.salary_max / 1000}k / 月`
  if (j.salary_min) return `${j.salary_min / 1000}k+ / 月`
  return '薪资面议'
}

async function toggleFavorite() {
  try {
    if (isFavorited.value) {
      await jobsApi.unfavorite(jobId.value)
      isFavorited.value = false
      uni.showToast({ title: '已取消收藏', icon: 'none' })
    } else {
      await jobsApi.favorite(jobId.value)
      isFavorited.value = true
      uni.showToast({ title: '已收藏', icon: 'success' })
    }
  } catch (_e) { }
}

function handleApply() {
  uni.showModal({
    title: '确认投递',
    content: `确定要投递"${job.value?.title}"职位吗？`,
    confirmText: '立即投递',
    success: async (res) => {
      if (res.confirm) {
        applying.value = true
        try {
          await applicationsApi.apply(jobId.value)
          uni.showToast({ title: '投递成功！', icon: 'success' })
        } catch (_e) { } finally {
          applying.value = false
        }
      }
    },
  })
}

async function goCompanyChat() {
  if (!job.value) return
  try {
    uni.showLoading({ title: '连接中...' })
    const res: any = await conversationsApi.initiate(jobId.value)
    uni.hideLoading()
    uni.navigateTo({ url: `/pages/chat/index?id=${res.id}` })
  } catch (_e) {
    uni.hideLoading()
  }
}
</script>

<template>
  <view class="page" :style="a11y.rootStyle">
    <!-- Loading state -->
    <view v-if="loading" class="loading-page">
      <text>加载中...</text>
    </view>

    <template v-else-if="job">
      <scroll-view scroll-y class="scroll-content">
        <!-- Header -->
        <view class="job-header-card">
          <view class="title-row">
            <text class="job-title">{{ job.title }}</text>
            <view class="company-logo">
              <image v-if="job.company_logo" :src="job.company_logo" mode="aspectFit" />
              <view v-else class="logo-placeholder">
                <text>{{ (job.company_name || '企')[0] }}</text>
              </view>
            </view>
          </view>
          <text class="job-salary">{{ formatSalary(job) }}</text>
          <view class="job-meta-row">
            <view class="meta-badge">
              <text>📍 {{ job.city || '远程' }}</text>
            </view>
            <view v-if="job.remote_ok" class="meta-badge remote">
              <text>🏠 可远程</text>
            </view>
            <view v-if="job.work_type" class="meta-badge">
              <text>{{ job.work_type }}</text>
            </view>
          </view>
          <text class="company-name">{{ job.company_name }}</text>
        </view>

        <!-- Accessibility features - prominent section -->
        <view v-if="job.accessibility_support?.length" class="a11y-card">
          <view class="a11y-header">
            <text class="a11y-title">♿ 无障碍设施</text>
            <text class="a11y-badge">{{ job.accessibility_support.length }}项</text>
          </view>
          <view class="a11y-tags">
            <AccessibilityTag
              v-for="tag in job.accessibility_support"
              :key="tag"
              :tag="tag"
            />
          </view>
        </view>

        <!-- Suitable disability types -->
        <view v-if="job.disability_types?.length" class="info-card">
          <text class="card-title">适合残障类型</text>
          <view class="disability-tags">
            <view
              v-for="type in job.disability_types"
              :key="type"
              class="disability-tag"
            >
              {{ disabilityLabel(type) }}
            </view>
          </view>
        </view>

        <!-- Job description -->
        <view class="info-card">
          <text class="card-title">职位描述</text>
          <text class="desc-text">{{ job.description }}</text>
        </view>

        <!-- Requirements -->
        <view class="info-card">
          <text class="card-title">任职要求</text>
          <view class="req-row">
            <view class="req-item">
              <text class="req-label">学历要求</text>
              <text class="req-value">{{ educationLabel(job.education_required) }}</text>
            </view>
            <view class="req-item">
              <text class="req-label">工作经验</text>
              <text class="req-value">{{ job.experience_required || '不限' }}</text>
            </view>
          </view>
          <view v-if="job.skill_tags?.length" class="skill-section">
            <text class="req-label">技能要求</text>
            <view class="skill-tags">
              <view v-for="tag in job.skill_tags" :key="tag" class="skill-tag">{{ tag }}</view>
            </view>
          </view>
          <view v-if="job.requirements" class="req-detail">
            <text class="desc-text">{{ job.requirements }}</text>
          </view>
        </view>

        <!-- Company info -->
        <view class="info-card company-card">
          <text class="card-title">公司信息</text>
          <view class="company-info-row">
            <view class="company-logo-lg">
              <image v-if="job.company_logo" :src="job.company_logo" mode="aspectFit" />
              <view v-else class="logo-placeholder-lg">
                <text>{{ (job.company_name || '企')[0] }}</text>
              </view>
            </view>
            <view class="company-detail">
              <text class="company-name-lg">{{ job.company_name }}</text>
              <text v-if="job.company_industry" class="company-meta">{{ job.company_industry }}</text>
              <text v-if="job.company_size" class="company-meta">{{ job.company_size }}</text>
            </view>
          </view>
          <view v-if="job.company_trust_score" class="trust-score">
            <text class="trust-label">信任评分</text>
            <view class="score-bar">
              <view class="score-fill" :style="{ width: (job.company_trust_score / 5 * 100) + '%' }" />
            </view>
            <text class="score-val">{{ job.company_trust_score }}/5</text>
          </view>
          <text v-if="job.company_description" class="company-desc">{{ job.company_description }}</text>
        </view>

        <view class="bottom-spacer" />
      </scroll-view>

      <!-- Bottom action bar -->
      <view class="action-bar">
        <view
          class="action-btn-icon"
          :class="{ favorited: isFavorited }"
          @tap="toggleFavorite"
        >
          <text class="action-icon">{{ isFavorited ? '❤️' : '🤍' }}</text>
          <text class="action-icon-label">{{ isFavorited ? '已收藏' : '收藏' }}</text>
        </view>
        <view class="action-btn-icon" @tap="goCompanyChat">
          <text class="action-icon">💬</text>
          <text class="action-icon-label">聊一聊</text>
        </view>
        <button
          class="btn-apply"
          :disabled="applying"
          @tap="handleApply"
        >
          {{ applying ? '投递中...' : '立即申请' }}
        </button>
      </view>
    </template>
  </view>
</template>

<style lang="scss" scoped>
.page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: #F5F6FA;
}

.loading-page {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  text { font-size: calc(28rpx * var(--font-scale)); color: #999; }
}

.scroll-content { flex: 1; }

.job-header-card {
  background: #fff;
  padding: 32rpx 32rpx 24rpx;
  margin-bottom: 16rpx;
}

.title-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 12rpx;
}

.job-title {
  font-size: calc(40rpx * var(--font-scale));
  font-weight: 700;
  color: #1a1a1a;
  flex: 1;
  line-height: 1.4;
}

.company-logo {
  width: 88rpx;
  height: 88rpx;
  border-radius: 16rpx;
  overflow: hidden;
  margin-left: 16rpx;
  image { width: 100%; height: 100%; }
}

.logo-placeholder {
  width: 88rpx;
  height: 88rpx;
  background: #4B7BEC;
  border-radius: 16rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  text { color: #fff; font-size: calc(32rpx * var(--font-scale)); font-weight: 700; }
}

.job-salary {
  font-size: calc(36rpx * var(--font-scale));
  font-weight: 700;
  color: #FF6B6B;
  display: block;
  margin-bottom: 16rpx;
}

.job-meta-row {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
  margin-bottom: 16rpx;
}

.meta-badge {
  height: 48rpx;
  padding: 0 16rpx;
  background: #F5F6FA;
  border-radius: 8rpx;
  display: flex;
  align-items: center;
  text { font-size: calc(22rpx * var(--font-scale)); color: #666; }
  &.remote { background: #E0F7FA; text { color: #26C6DA; } }
}

.company-name { font-size: calc(26rpx * var(--font-scale)); color: #666; }

.a11y-card {
  background: #fff;
  border-radius: 0;
  padding: 24rpx 32rpx;
  margin-bottom: 16rpx;
  border-left: 8rpx solid #4B7BEC;
}

.a11y-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16rpx;
}

.a11y-title { font-size: calc(30rpx * var(--font-scale)); font-weight: 700; color: #1a1a1a; }

.a11y-badge {
  background: #4B7BEC;
  color: #fff;
  font-size: calc(20rpx * var(--font-scale));
  padding: 4rpx 12rpx;
  border-radius: 12rpx;
}

.a11y-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
}

.info-card {
  background: #fff;
  padding: 24rpx 32rpx;
  margin-bottom: 16rpx;
}

.card-title {
  font-size: calc(30rpx * var(--font-scale));
  font-weight: 700;
  color: #1a1a1a;
  display: block;
  margin-bottom: 16rpx;
}

.disability-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
}

.disability-tag {
  height: 56rpx;
  padding: 0 20rpx;
  background: #EFF3FF;
  color: #4B7BEC;
  border-radius: 8rpx;
  display: flex;
  align-items: center;
  font-size: calc(24rpx * var(--font-scale));
  font-weight: 500;
}

.desc-text {
  font-size: calc(28rpx * var(--font-scale));
  color: #444;
  line-height: 1.8;
  display: block;
  white-space: pre-wrap;
}

.req-row {
  display: flex;
  gap: 16rpx;
  margin-bottom: 20rpx;
}

.req-item {
  flex: 1;
  background: #F5F6FA;
  border-radius: 12rpx;
  padding: 16rpx 20rpx;
}

.req-label {
  font-size: calc(22rpx * var(--font-scale));
  color: #999;
  display: block;
  margin-bottom: 6rpx;
}

.req-value {
  font-size: calc(28rpx * var(--font-scale));
  color: #1a1a1a;
  font-weight: 500;
  display: block;
}

.skill-section { margin-bottom: 16rpx; }

.skill-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 10rpx;
  margin-top: 10rpx;
}

.skill-tag {
  height: 52rpx;
  padding: 0 20rpx;
  background: #F0F0F0;
  color: #666;
  border-radius: 8rpx;
  display: flex;
  align-items: center;
  font-size: calc(22rpx * var(--font-scale));
}

.req-detail { margin-top: 16rpx; }

.company-info-row {
  display: flex;
  gap: 20rpx;
  margin-bottom: 20rpx;
}

.company-logo-lg {
  width: 100rpx;
  height: 100rpx;
  border-radius: 16rpx;
  overflow: hidden;
  image { width: 100%; height: 100%; }
}

.logo-placeholder-lg {
  width: 100rpx;
  height: 100rpx;
  background: #4B7BEC;
  border-radius: 16rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  text { color: #fff; font-size: calc(36rpx * var(--font-scale)); font-weight: 700; }
}

.company-detail { flex: 1; }
.company-name-lg { font-size: calc(30rpx * var(--font-scale)); font-weight: 600; color: #1a1a1a; display: block; margin-bottom: 8rpx; }
.company-meta { font-size: calc(24rpx * var(--font-scale)); color: #666; display: block; margin-bottom: 4rpx; }

.trust-score {
  display: flex;
  align-items: center;
  gap: 16rpx;
  margin-bottom: 16rpx;
}

.trust-label { font-size: calc(24rpx * var(--font-scale)); color: #666; white-space: nowrap; }

.score-bar {
  flex: 1;
  height: 10rpx;
  background: #eee;
  border-radius: 5rpx;
  overflow: hidden;
}

.score-fill {
  height: 100%;
  background: #FED330;
  border-radius: 5rpx;
}

.score-val { font-size: calc(24rpx * var(--font-scale)); color: #F9A825; font-weight: 600; white-space: nowrap; }
.company-desc { font-size: calc(26rpx * var(--font-scale)); color: #666; line-height: 1.7; display: block; }

.bottom-spacer { height: 160rpx; }

.action-bar {
  display: flex;
  align-items: center;
  padding: 16rpx 32rpx;
  background: #fff;
  box-shadow: 0 -2rpx 12rpx rgba(0,0,0,0.08);
  gap: 16rpx;
}

.action-btn-icon {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 88rpx;
  min-height: 88rpx;
  justify-content: center;
  gap: 4rpx;

  &.favorited .action-icon-label { color: #FC5C65; }
}

.action-icon { font-size: 36rpx; }
.action-icon-label { font-size: calc(20rpx * var(--font-scale)); color: #666; }

.btn-apply {
  flex: 1;
  height: 88rpx;
  background: #4B7BEC;
  color: #fff;
  border-radius: 16rpx;
  font-size: calc(30rpx * var(--font-scale));
  font-weight: 600;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;

  &[disabled] { opacity: 0.6; }
}
</style>
