<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { getPushTasks, createPushTask } from '@/api/ops'
import StatusTag from '@/components/StatusTag.vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance } from 'element-plus'
import dayjs from 'dayjs'

import { Search, Plus } from '@element-plus/icons-vue'
const activeTab = ref('list')
const loading = ref(false)
const list = ref<any[]>([])
const total = ref(0)

const listFilter = reactive({
  status: '',
  page: 1,
  page_size: 20,
})

// Create form
const formRef = ref<FormInstance>()
const form = reactive({
  title: '',
  content: '',
  disability_types: [] as string[],
  regions: [] as string[],
  activity_status: '',
  voice_enabled: false,
  schedule_type: 'IMMEDIATE',
  schedule_time: '',
})
const formLoading = ref(false)
const estimatedCount = ref<number | null>(null)
const estimating = ref(false)

// Task detail
const detailVisible = ref(false)
const detailTask = ref<any>(null)

async function loadList() {
  loading.value = true
  try {
    const res: any = await getPushTasks(listFilter)
    list.value = res?.items ?? res ?? []
    total.value = res?.total ?? list.value.length
  } catch {
    list.value = []
  } finally {
    loading.value = false
  }
}

function handleCancel(_task: any) {
  ElMessage.warning('取消功能暂未开放')
}

function openDetail(task: any) {
  detailTask.value = task
  detailVisible.value = true
}

async function submitCreate() {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  formLoading.value = true
  try {
    const data: any = {
      title: form.title,
      content: form.content,
      voice_enabled: form.voice_enabled,
      target: {
        disability_types: form.disability_types,
        regions: form.regions,
        activity_status: form.activity_status || undefined,
      },
      schedule_type: form.schedule_type,
      schedule_time: form.schedule_type === 'SCHEDULED' ? form.schedule_time : undefined,
    }
    await createPushTask(data)
    ElMessage.success('推送任务已创建')
    Object.assign(form, {
      title: '', content: '', disability_types: [], regions: [],
      activity_status: '', voice_enabled: false, schedule_type: 'IMMEDIATE', schedule_time: ''
    })
    estimatedCount.value = null
    activeTab.value = 'list'
    loadList()
  } finally {
    formLoading.value = false
  }
}

function doEstimate() {
  ElMessage.warning('估算功能暂未开放')
}

function progressPct(a: number, b: number) {
  if (!b) return 0
  return Math.round((a / b) * 100)
}

onMounted(loadList)
</script>

<template>
  <div class="page-container">
    <div class="page-header">
      <span class="page-title">消息推送</span>
    </div>

    <el-tabs v-model="activeTab">
      <!-- Task List -->
      <el-tab-pane label="推送任务列表" name="list">
        <el-card shadow="never" style="margin-bottom: 16px">
          <div class="search-bar">
            <el-select v-model="listFilter.status" placeholder="状态" clearable style="width: 120px">
              <el-option label="待发送" value="SCHEDULED" />
              <el-option label="已发送" value="SENT" />
              <el-option label="发送失败" value="FAILED" />
            </el-select>
            <el-button type="primary" :icon="Search" @click="() => { listFilter.page = 1; loadList() }">搜索</el-button>
            <el-button type="primary" :icon="Plus" @click="activeTab = 'create'">创建任务</el-button>
          </div>
        </el-card>

        <el-card shadow="never">
          <el-table :data="list" v-loading="loading" border stripe>
            <el-table-column prop="title" label="推送标题" min-width="180" show-overflow-tooltip />
            <el-table-column label="状态" width="100">
              <template #default="{ row }"><StatusTag :status="row.status" /></template>
            </el-table-column>
            <el-table-column label="目标受众" width="80">
              <template #default="{ row }">{{ row.target_count ?? '-' }}人</template>
            </el-table-column>
            <el-table-column label="发送数" width="80">
              <template #default="{ row }">{{ row.send_count ?? '-' }}</template>
            </el-table-column>
            <el-table-column label="触达率" width="90">
              <template #default="{ row }">
                <span v-if="row.send_count">
                  {{ progressPct(row.reach_count ?? 0, row.send_count) }}%
                </span>
                <span v-else>-</span>
              </template>
            </el-table-column>
            <el-table-column label="计划时间" width="150">
              <template #default="{ row }">
                {{ row.schedule_time ? dayjs(row.schedule_time).format('YYYY-MM-DD HH:mm') : '立即发送' }}
              </template>
            </el-table-column>
            <el-table-column label="操作" width="150" fixed="right">
              <template #default="{ row }">
                <el-button size="small" link type="primary" @click="openDetail(row)">详情</el-button>
                <el-button
                  v-if="row.status === 'SCHEDULED'"
                  size="small"
                  link
                  type="danger"
                  @click="handleCancel(row)"
                >取消</el-button>
              </template>
            </el-table-column>
          </el-table>
          <div style="display: flex; justify-content: flex-end; margin-top: 16px">
            <el-pagination
              v-model:current-page="listFilter.page"
              v-model:page-size="listFilter.page_size"
              :total="total"
              layout="total, sizes, prev, pager, next"
              @change="() => loadList()"
            />
          </div>
        </el-card>
      </el-tab-pane>

      <!-- Create Task -->
      <el-tab-pane label="创建推送任务" name="create">
        <el-card shadow="never">
          <el-form ref="formRef" :model="form" label-width="110px">
            <el-row :gutter="24">
              <el-col :span="14">
                <el-form-item
                  label="推送标题"
                  prop="title"
                  :rules="[{ required: true, message: '请输入标题' }]"
                >
                  <el-input v-model="form.title" placeholder="推送标题..." />
                </el-form-item>
                <el-form-item
                  label="推送内容"
                  prop="content"
                  :rules="[{ required: true, message: '请输入内容' }]"
                >
                  <el-input v-model="form.content" type="textarea" :rows="5" placeholder="推送内容..." />
                </el-form-item>
                <el-form-item label="语音合成">
                  <el-switch v-model="form.voice_enabled" />
                  <span style="margin-left: 8px; font-size: 12px; color: #888">开启后同时推送语音版本</span>
                </el-form-item>
                <el-form-item label="发送时间">
                  <el-radio-group v-model="form.schedule_type">
                    <el-radio value="IMMEDIATE">立即发送</el-radio>
                    <el-radio value="SCHEDULED">定时发送</el-radio>
                  </el-radio-group>
                </el-form-item>
                <el-form-item v-if="form.schedule_type === 'SCHEDULED'" label="计划时间">
                  <el-date-picker
                    v-model="form.schedule_time"
                    type="datetime"
                    value-format="YYYY-MM-DDTHH:mm:ss"
                    placeholder="选择发送时间"
                    :disabled-date="(d: Date) => d < new Date()"
                  />
                </el-form-item>
              </el-col>

              <el-col :span="10">
                <div style="background: #f8f9fa; border-radius: 8px; padding: 16px; margin-bottom: 16px">
                  <div style="font-weight: 600; margin-bottom: 12px">受众筛选</div>
                  <el-form-item label="残疾类型" style="margin-bottom: 12px">
                    <el-select
                      v-model="form.disability_types"
                      multiple
                      placeholder="不限"
                      style="width: 100%"
                    >
                      <el-option label="视力残疾" value="VISUAL" />
                      <el-option label="听力残疾" value="HEARING" />
                      <el-option label="言语残疾" value="SPEECH" />
                      <el-option label="肢体残疾" value="PHYSICAL" />
                      <el-option label="智力残疾" value="INTELLECTUAL" />
                      <el-option label="精神残疾" value="MENTAL" />
                    </el-select>
                  </el-form-item>
                  <el-form-item label="活跃状态" style="margin-bottom: 12px">
                    <el-select v-model="form.activity_status" placeholder="不限" clearable style="width: 100%">
                      <el-option label="近7日活跃" value="ACTIVE_7D" />
                      <el-option label="近30日活跃" value="ACTIVE_30D" />
                      <el-option label="沉默用户" value="INACTIVE" />
                    </el-select>
                  </el-form-item>
                  <el-button
                    type="info"
                    size="small"
                    :loading="estimating"
                    @click="doEstimate"
                    style="width: 100%"
                  >估算目标人数</el-button>
                  <div v-if="estimatedCount !== null" style="text-align: center; margin-top: 12px">
                    <div style="font-size: 24px; font-weight: 700; color: #409eff">{{ estimatedCount.toLocaleString() }}</div>
                    <div style="font-size: 12px; color: #888">预计覆盖用户</div>
                  </div>
                </div>
              </el-col>
            </el-row>

            <el-form-item>
              <el-button @click="activeTab = 'list'">取消</el-button>
              <el-button type="primary" :loading="formLoading" @click="submitCreate">创建推送任务</el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </el-tab-pane>
    </el-tabs>

    <!-- Task Detail Dialog -->
    <el-dialog v-model="detailVisible" title="推送任务详情" width="560px">
      <template v-if="detailTask">
        <el-descriptions :column="2" border size="small" style="margin-bottom: 16px">
          <el-descriptions-item label="标题" :span="2">{{ detailTask.title }}</el-descriptions-item>
          <el-descriptions-item label="状态">
            <StatusTag :status="detailTask.status" />
          </el-descriptions-item>
          <el-descriptions-item label="语音推送">
            {{ detailTask.voice_enabled ? '是' : '否' }}
          </el-descriptions-item>
        </el-descriptions>

        <div style="font-weight: 600; margin-bottom: 12px">发送统计</div>
        <div v-for="(item, key) in [
          { label: '发送数', value: detailTask.send_count ?? 0, total: detailTask.target_count ?? 0 },
          { label: '触达数', value: detailTask.reach_count ?? 0, total: detailTask.send_count ?? 0 },
          { label: '打开数', value: detailTask.open_count ?? 0, total: detailTask.reach_count ?? 0 },
        ]" :key="key" style="margin-bottom: 16px">
          <div style="display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 4px">
            <span>{{ item.label }}</span>
            <span>{{ item.value }} / {{ item.total }} ({{ progressPct(item.value, item.total) }}%)</span>
          </div>
          <el-progress
            :percentage="progressPct(item.value, item.total)"
            :stroke-width="8"
            :show-text="false"
          />
        </div>
      </template>
    </el-dialog>
  </div>
</template>


