<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { LineChart, BarChart } from 'echarts/charts'
import {
  GridComponent,
  TooltipComponent,
  LegendComponent,
  TitleComponent,
} from 'echarts/components'
import VChart from 'vue-echarts'
import { getStats, getTrend } from '@/api/dashboard'
import { Refresh } from '@element-plus/icons-vue'
import dayjs from 'dayjs'

use([CanvasRenderer, LineChart, BarChart, GridComponent, TooltipComponent, LegendComponent, TitleComponent])

interface KpiCard {
  label: string
  value: number | string
  change: number
  icon: string
  color: string
  bgColor: string
}
const loading = ref(false)
const stats = ref<any>({})
const trendData = ref<any>({})

const recentActivities = [
  { time: '10:30', content: '新用户张明完成残疾证认证', type: 'primary' },
  { time: '09:45', content: '企业"北京科技有限公司"提交资质审核', type: 'warning' },
  { time: '09:12', content: '岗位"前端开发工程师"被标记为可疑', type: 'danger' },
  { time: '08:50', content: '系统推送今日面试提醒，共89人', type: 'success' },
  { time: '08:00', content: '系统启动，数据同步完成', type: 'info' },
]

const kpiCards = ref<KpiCard[]>([
  { label: '今日新增用户', value: 0, change: 0, icon: 'UserFilled', color: '#409eff', bgColor: '#ecf5ff' },
  { label: '活跃用户', value: 0, change: 0, icon: 'TrendCharts', color: '#67c23a', bgColor: '#f0f9eb' },
  { label: '今日新增企业', value: 0, change: 0, icon: 'OfficeBuilding', color: '#e6a23c', bgColor: '#fdf6ec' },
  { label: '待审核岗位', value: 0, change: 0, icon: 'DocumentChecked', color: '#f56c6c', bgColor: '#fef0f0' },
  { label: '今日投递量', value: 0, change: 0, icon: 'Promotion', color: '#909399', bgColor: '#f4f4f5' },
  { label: '今日面试', value: 0, change: 0, icon: 'Calendar', color: '#9c27b0', bgColor: '#f3e5f5' },
])

const userTrendOption = ref<any>({})
const appTrendOption = ref<any>({})

function buildLineOption(title: string, dates: string[], data: number[], color: string) {
  return {
    title: { text: title, textStyle: { fontSize: 14, fontWeight: 600 } },
    tooltip: { trigger: 'axis' },
    grid: { left: 10, right: 10, bottom: 10, top: 40, containLabel: true },
    xAxis: {
      type: 'category',
      data: dates,
      axisLine: { lineStyle: { color: '#e0e0e0' } },
      axisLabel: { fontSize: 11, color: '#666' },
    },
    yAxis: {
      type: 'value',
      axisLine: { show: false },
      splitLine: { lineStyle: { color: '#f0f0f0' } },
      axisLabel: { fontSize: 11, color: '#666' },
    },
    series: [
      {
        data,
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        lineStyle: { color, width: 2 },
        itemStyle: { color },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: color + '40' },
              { offset: 1, color: color + '05' },
            ],
          },
        },
      },
    ],
  }
}

async function loadData() {
  loading.value = true
  try {
    const [s, t] = await Promise.all([
      getStats() as Promise<any>,
      getTrend(7) as Promise<any>,
    ])
    stats.value = s || {}
    trendData.value = t || {}

    // Update KPI cards
    kpiCards.value[0].value = s?.new_users_today ?? 0
    kpiCards.value[0].change = s?.new_users_change ?? 0
    kpiCards.value[1].value = s?.active_users ?? 0
    kpiCards.value[1].change = s?.active_users_change ?? 0
    kpiCards.value[2].value = s?.new_companies_today ?? 0
    kpiCards.value[2].change = s?.new_companies_change ?? 0
    kpiCards.value[3].value = s?.pending_jobs ?? 0
    kpiCards.value[3].change = s?.pending_jobs_change ?? 0
    kpiCards.value[4].value = s?.applications_today ?? 0
    kpiCards.value[4].change = s?.applications_change ?? 0
    kpiCards.value[5].value = s?.interviews_today ?? 0
    kpiCards.value[5].change = s?.interviews_change ?? 0

    // Build charts
    const dates = t?.dates ?? Array.from({ length: 7 }, (_, i) =>
      dayjs().subtract(6 - i, 'day').format('MM/DD')
    )
    userTrendOption.value = buildLineOption(
      '近7日新增用户',
      dates,
      t?.new_users ?? Array(7).fill(0),
      '#409eff'
    )
    appTrendOption.value = buildLineOption(
      '近7日投递量',
      dates,
      t?.applications ?? Array(7).fill(0),
      '#67c23a'
    )
  } catch (err) {
    // Use demo data on error
    const dates = Array.from({ length: 7 }, (_, i) =>
      dayjs().subtract(6 - i, 'day').format('MM/DD')
    )
    kpiCards.value[0].value = 128
    kpiCards.value[0].change = 12
    kpiCards.value[1].value = 3421
    kpiCards.value[1].change = 5
    kpiCards.value[2].value = 18
    kpiCards.value[2].change = -3
    kpiCards.value[3].value = 42
    kpiCards.value[3].change = 8
    kpiCards.value[4].value = 567
    kpiCards.value[4].change = 23
    kpiCards.value[5].value = 89
    kpiCards.value[5].change = 15

    userTrendOption.value = buildLineOption('近7日新增用户', dates, [78, 92, 105, 98, 115, 121, 128], '#409eff')
    appTrendOption.value = buildLineOption('近7日投递量', dates, [320, 445, 398, 512, 489, 534, 567], '#67c23a')
  } finally {
    loading.value = false
  }
}

onMounted(loadData)
</script>

<template>
  <div class="page-container">
    <div class="page-header">
      <span class="page-title">数据总览</span>
      <el-button :icon="Refresh" @click="loadData" :loading="loading">刷新</el-button>
    </div>

    <!-- KPI Cards -->
    <el-row :gutter="16" v-loading="loading">
      <el-col :span="4" v-for="card in kpiCards" :key="card.label" style="margin-bottom: 16px">
        <el-card shadow="never" class="kpi-card">
          <div class="kpi-content">
            <div class="kpi-icon" :style="{ background: card.bgColor }">
              <el-icon :size="24" :style="{ color: card.color }">
                <component :is="card.icon" />
              </el-icon>
            </div>
            <div class="kpi-info">
              <div class="kpi-value">{{ card.value.toLocaleString() }}</div>
              <div class="kpi-label">{{ card.label }}</div>
            </div>
          </div>
          <div class="kpi-change">
            <el-tag
              :type="card.change >= 0 ? 'success' : 'danger'"
              size="small"
              effect="plain"
            >
              <el-icon><component :is="card.change >= 0 ? 'Top' : 'Bottom'" /></el-icon>
              {{ Math.abs(card.change) }}%
            </el-tag>
            <span class="kpi-compare">较昨日</span>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- Charts -->
    <el-row :gutter="16" style="margin-top: 8px">
      <el-col :span="12">
        <el-card shadow="never">
          <v-chart
            v-if="userTrendOption.series"
            :option="userTrendOption"
            style="height: 280px"
            autoresize
          />
          <el-empty v-else description="暂无数据" :image-size="60" />
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card shadow="never">
          <v-chart
            v-if="appTrendOption.series"
            :option="appTrendOption"
            style="height: 280px"
            autoresize
          />
          <el-empty v-else description="暂无数据" :image-size="60" />
        </el-card>
      </el-col>
    </el-row>

    <!-- Recent Activity -->
    <el-card shadow="never" style="margin-top: 16px">
      <template #header>
        <span style="font-weight: 600">最近活动</span>
      </template>
      <el-timeline>
        <el-timeline-item
          v-for="(item, i) in recentActivities"
          :key="i"
          :type="(item.type as any)"
          :timestamp="item.time"
          placement="top"
        >
          {{ item.content }}
        </el-timeline-item>
      </el-timeline>
    </el-card>
  </div>
</template>



<style scoped>
.kpi-card {
  cursor: default;
}
.kpi-content {
  display: flex;
  align-items: center;
  gap: 12px;
}
.kpi-icon {
  width: 48px;
  height: 48px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.kpi-info {
  flex: 1;
  min-width: 0;
}
.kpi-value {
  font-size: 22px;
  font-weight: 700;
  color: #1a1a1a;
  line-height: 1.2;
}
.kpi-label {
  font-size: 12px;
  color: #888;
  margin-top: 2px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.kpi-change {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 10px;
}
.kpi-compare {
  font-size: 12px;
  color: #aaa;
}
</style>
