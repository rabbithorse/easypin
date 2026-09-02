<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { onReachBottom, onPullDownRefresh } from '@dcloudio/uni-app'
import JobCard from '../../components/JobCard.vue'
import { jobsApi } from '../../api/jobs'
import { profileApi } from '../../api/profile'
import { useJobPreferenceStore } from '../../stores/jobPreference'
import { DISABILITY_OPTIONS, EDUCATION_OPTIONS } from '../../utils/labels'

const prefStore = useJobPreferenceStore()

const activeSort = ref<'recommend' | 'latest' | 'salary'>('recommend')
const jobs = ref<any[]>([])
const loading = ref(false)
const refreshing = ref(false)
const noMore = ref(false)
const page = ref(1)
const pageSize = 10

const showFilterPanel = ref(false)
const filters = reactive({
  city: '',
  salary_min: '',
  salary_max: '',
  accessibility_needs: [] as string[],
  disability_types: [] as string[],
  education: '',
})

const accessibilityOptions = [
  { value: 'ramp', label: '无障碍坡道' },
  { value: 'sign_language', label: '手语支持' },
  { value: 'screen_reader_pc', label: '屏幕阅读器' },
  { value: 'flexible_hours', label: '弹性工时' },
  { value: 'remote_work', label: '远程办公' },
  { value: 'hearing_device', label: '助听设备' },
]
const disabilityOptions = DISABILITY_OPTIONS
const educationOptions = EDUCATION_OPTIONS
const educationIndex = ref(0)

async function loadJobs(reset = false, fromRefresh = false) {
  if (loading.value || (noMore.value && !reset)) {
    if (fromRefresh) refreshing.value = false
    return
  }
  loading.value = true
  if (reset) {
    page.value = 1
    noMore.value = false
  }
  try {
    const filterParams = buildFilterParams()
    const params: any = {
      page: page.value,
      page_size: pageSize,
      sort: activeSort.value,
      ...filterParams,
    }
    // The recommend endpoint ignores accessibility/keyword filters, so fall
    // back to the list endpoint whenever any filter is active.
    const hasFilter = Object.keys(filterParams).length > 0
    const res = await (activeSort.value === 'recommend' && !hasFilter
      ? jobsApi.recommend(params)
      : jobsApi.list(params))
    const list = Array.isArray(res) ? res : (res as any).items || []
    if (reset) jobs.value = list
    else jobs.value.push(...list)
    if (list.length < pageSize) noMore.value = true
    else page.value++
  } catch {
    // error handled in http.ts
  } finally {
    loading.value = false
    if (fromRefresh) refreshing.value = false
  }
}

function buildFilterParams() {
  const p: any = {}
  if (filters.city) p.city = filters.city
  if (filters.salary_min) p.salary_min = Number(filters.salary_min) * 1000
  if (filters.salary_max) p.salary_max = Number(filters.salary_max) * 1000
  if (filters.accessibility_needs.length) p.accessibility_support = filters.accessibility_needs.join(',')
  if (filters.disability_types.length) p.disability_types = filters.disability_types.join(',')
  if (filters.education) p.education = filters.education
  return p
}

function setSort(s: typeof activeSort.value) {
  activeSort.value = s
  loadJobs(true)
}

function toggleFilter(arr: string[], val: string) {
  const idx = arr.indexOf(val)
  if (idx === -1) arr.push(val)
  else arr.splice(idx, 1)
}

function applyFilter() {
  showFilterPanel.value = false
  loadJobs(true)
}

function resetFilter() {
  Object.assign(filters, {
    city: '',
    salary_min: '',
    salary_max: '',
    accessibility_needs: [],
    disability_types: [],
    education: '',
  })
  educationIndex.value = 0
}

function goSearch() {
  uni.navigateTo({ url: '/pages/search/index' })
}

function goJobDetail(job: any) {
  uni.navigateTo({ url: `/pages/job-detail/index?id=${job.id}` })
}

function goSetPreference() {
  uni.navigateTo({ url: '/pages/profile/settings' })
}

function onEducationChange(e: any) {
  educationIndex.value = e.detail.value
  filters.education = educationOptions[educationIndex.value].value
}

onMounted(async () => {
  try {
    const pref = await profileApi.getPreference()
    prefStore.setPreference(pref)
  } catch (_e) { }
  loadJobs(true)
})

function onRefresh() {
  refreshing.value = true
  loadJobs(true, true)
}

onPullDownRefresh(() => {
  refreshing.value = true
  loadJobs(true, true).finally(() => {
    uni.stopPullDownRefresh()
  })
})

onReachBottom(() => {
  loadJobs()
})
</script>

<template>
  <view class="page">
    <!-- Search bar -->
    <view class="search-bar" @tap="goSearch">
      <view class="search-input-wrap">
        <text class="search-icon">🔍</text>
        <text class="search-placeholder">搜索职位、公司、技能...</text>
      </view>
    </view>

    <!-- Preference notice -->
    <view v-if="!prefStore.hasPreference" class="pref-notice" @tap="goSetPreference">
      <text class="pref-icon">🎯</text>
      <view class="pref-text">
        <text class="pref-title">设置求职偏好，获取精准推荐</text>
        <text class="pref-sub">填写您的期望职位、城市和薪资</text>
      </view>
      <text class="pref-arrow">›</text>
    </view>

    <!-- Sort tabs -->
    <view class="sort-tabs">
      <view
        v-for="item in [{ key: 'recommend', label: '推荐' }, { key: 'latest', label: '最新' }, { key: 'salary', label: '薪资' }]"
        :key="item.key"
        class="sort-tab"
        :class="{ active: activeSort === item.key }"
        @tap="setSort(item.key as any)"
      >
        {{ item.label }}
      </view>
    </view>

    <!-- Filter chips -->
    <scroll-view scroll-x class="filter-row">
      <view
        class="filter-chip"
        :class="{ active: showFilterPanel }"
        @tap="showFilterPanel = !showFilterPanel"
      >
        <text>筛选</text>
        <text class="chip-arrow">{{ showFilterPanel ? '▲' : '▼' }}</text>
      </view>
      <view v-if="filters.city" class="filter-chip active">
        <text>{{ filters.city }}</text>
      </view>
      <view v-if="filters.salary_min || filters.salary_max" class="filter-chip active">
        <text>薪资: {{ filters.salary_min || 0 }}k-{{ filters.salary_max || '不限' }}</text>
      </view>
      <view v-if="filters.accessibility_needs.length" class="filter-chip active">
        <text>无障碍 ({{ filters.accessibility_needs.length }})</text>
      </view>
    </scroll-view>

    <!-- Filter panel -->
    <view v-if="showFilterPanel" class="filter-panel">
      <view class="filter-section">
        <text class="filter-label">城市</text>
        <view class="input-wrap">
          <input v-model="filters.city" class="filter-input" placeholder="输入城市，如：北京" placeholder-class="ph" />
        </view>
      </view>
      <view class="filter-section">
        <text class="filter-label">薪资范围（千元）</text>
        <view class="salary-row">
          <view class="input-wrap salary-input">
            <input v-model="filters.salary_min" class="filter-input" type="number" placeholder="最低" placeholder-class="ph" />
          </view>
          <text class="salary-sep">-</text>
          <view class="input-wrap salary-input">
            <input v-model="filters.salary_max" class="filter-input" type="number" placeholder="最高" placeholder-class="ph" />
          </view>
        </view>
      </view>
      <view class="filter-section">
        <text class="filter-label">无障碍设施</text>
        <view class="chip-grid">
          <view
            v-for="opt in accessibilityOptions"
            :key="opt.value"
            class="select-chip"
            :class="{ selected: filters.accessibility_needs.includes(opt.value) }"
            @tap="toggleFilter(filters.accessibility_needs, opt.value)"
          >
            {{ opt.label }}
          </view>
        </view>
      </view>
      <view class="filter-section">
        <text class="filter-label">残障类型</text>
        <view class="chip-grid">
          <view
            v-for="opt in disabilityOptions"
            :key="opt.value"
            class="select-chip"
            :class="{ selected: filters.disability_types.includes(opt.value) }"
            @tap="toggleFilter(filters.disability_types, opt.value)"
          >
            {{ opt.label }}
          </view>
        </view>
      </view>
      <view class="filter-section">
        <text class="filter-label">学历要求</text>
        <picker mode="selector" :range="educationOptions" range-key="label" :value="educationIndex" @change="onEducationChange">
          <view class="picker-chip">
            <text>{{ educationOptions[educationIndex].label }}</text>
            <text class="chip-arrow">▼</text>
          </view>
        </picker>
      </view>
      <view class="filter-actions">
        <button class="btn-reset" @tap="resetFilter">重置</button>
        <button class="btn-apply" @tap="applyFilter">确定</button>
      </view>
    </view>

    <!-- Job list -->
    <scroll-view
      scroll-y
      class="job-list"
      @scrolltolower="loadJobs()"
    >
      <view class="list-padding">
        <view v-if="jobs.length === 0 && !loading" class="empty-state">
          <text class="empty-icon">🔍</text>
          <text class="empty-title">暂无职位</text>
          <text class="empty-sub">换个筛选条件试试</text>
        </view>
        <JobCard
          v-for="job in jobs"
          :key="job.id"
          :job="job"
          @click="goJobDetail"
        />
        <view v-if="loading && jobs.length > 0" class="loading-more">
          <text>加载中...</text>
        </view>
        <view v-if="noMore && jobs.length > 0" class="no-more">
          <text>已显示全部职位</text>
        </view>
      </view>
    </scroll-view>
  </view>
</template>

<style lang="scss" scoped>
.page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: #F5F6FA;
}

.search-bar {
  background: #fff;
  padding: 16rpx 24rpx;
  position: sticky;
  top: 0;
  z-index: 100;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.06);
}

.search-input-wrap {
  background: #F5F6FA;
  border-radius: 40rpx;
  height: 72rpx;
  display: flex;
  align-items: center;
  padding: 0 24rpx;
  gap: 12rpx;
}

.search-icon { font-size: 28rpx; }
.search-placeholder { font-size: 26rpx; color: #bbb; flex: 1; }

.pref-notice {
  display: flex;
  align-items: center;
  background: #EFF3FF;
  padding: 20rpx 24rpx;
  gap: 16rpx;
  min-height: 88rpx;
}

.pref-icon { font-size: 36rpx; }
.pref-text { flex: 1; }
.pref-title { font-size: 26rpx; color: #4B7BEC; font-weight: 600; display: block; }
.pref-sub { font-size: 22rpx; color: #4B7BEC; opacity: 0.7; display: block; margin-top: 4rpx; }
.pref-arrow { font-size: 32rpx; color: #4B7BEC; }

.sort-tabs {
  display: flex;
  background: #fff;
  border-bottom: 1rpx solid #eee;
}

.sort-tab {
  flex: 1;
  height: 80rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28rpx;
  color: #666;
  &.active {
    color: #4B7BEC;
    font-weight: 600;
    border-bottom: 4rpx solid #4B7BEC;
  }
}

.filter-row {
  background: #fff;
  padding: 16rpx 24rpx;
  white-space: nowrap;
  border-bottom: 1rpx solid #eee;
}

.filter-chip {
  display: inline-flex;
  align-items: center;
  gap: 6rpx;
  height: 56rpx;
  padding: 0 20rpx;
  border: 2rpx solid #E5E5E5;
  border-radius: 28rpx;
  font-size: 24rpx;
  color: #666;
  margin-right: 12rpx;
  &.active {
    border-color: #4B7BEC;
    background: #EFF3FF;
    color: #4B7BEC;
  }
}

.chip-arrow { font-size: 18rpx; }

.filter-panel {
  background: #fff;
  padding: 24rpx;
  border-bottom: 2rpx solid #eee;
}

.filter-section { margin-bottom: 24rpx; }
.filter-label { font-size: 26rpx; font-weight: 600; color: #333; display: block; margin-bottom: 12rpx; }

.input-wrap {
  border: 2rpx solid #E5E5E5;
  border-radius: 12rpx;
  overflow: hidden;
}

.filter-input {
  height: 80rpx;
  padding: 0 20rpx;
  font-size: 26rpx;
  color: #1a1a1a;
  width: 100%;
}

.ph { color: #bbb; }

.salary-row {
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.salary-input { flex: 1; }
.salary-sep { font-size: 28rpx; color: #999; }

.chip-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
}

.select-chip {
  height: 60rpx;
  padding: 0 20rpx;
  border: 2rpx solid #E5E5E5;
  border-radius: 30rpx;
  display: flex;
  align-items: center;
  font-size: 24rpx;
  color: #666;
  &.selected {
    border-color: #4B7BEC;
    background: #EFF3FF;
    color: #4B7BEC;
  }
}

.picker-chip {
  display: inline-flex;
  align-items: center;
  gap: 8rpx;
  height: 60rpx;
  padding: 0 20rpx;
  border: 2rpx solid #E5E5E5;
  border-radius: 30rpx;
  font-size: 24rpx;
  color: #666;
}

.filter-actions {
  display: flex;
  gap: 16rpx;
  margin-top: 8rpx;
}

.btn-reset {
  flex: 1;
  height: 88rpx;
  background: #F5F6FA;
  color: #666;
  border-radius: 12rpx;
  font-size: 28rpx;
  border: 2rpx solid #E5E5E5;
  display: flex;
  align-items: center;
  justify-content: center;
}

.btn-apply {
  flex: 2;
  height: 88rpx;
  background: #4B7BEC;
  color: #fff;
  border-radius: 12rpx;
  font-size: 28rpx;
  font-weight: 600;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
}

.job-list { flex: 1; }
.list-padding { padding: 16rpx 16rpx 32rpx; }

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 120rpx 40rpx;
}

.empty-icon { font-size: 80rpx; margin-bottom: 20rpx; }
.empty-title { font-size: 30rpx; color: #999; margin-bottom: 8rpx; }
.empty-sub { font-size: 24rpx; color: #ccc; }

.loading-more, .no-more {
  text-align: center;
  padding: 24rpx;
  text { font-size: 24rpx; color: #bbb; }
}
</style>
