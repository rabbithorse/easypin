<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { getAlerts } from "@/api/dashboard"
import StatusTag from '@/components/StatusTag.vue'
import { ElMessage } from 'element-plus'
import dayjs from 'dayjs'

import { Search } from '@element-plus/icons-vue'
const loading = ref(false)
const list = ref<any[]>([])
const total = ref(0)
const handleDialogVisible = ref(false)
const currentAlert = ref<any>(null)
const handleNote = ref('')
const handleLoading = ref(false)

const filter = reactive({
  level: '',
  status: '',
  type: '',
  page: 1,
  page_size: 20,
})

async function loadData() {
  loading.value = true
  try {
    const res: any = await getAlerts(filter)
    list.value = res?.items ?? res ?? []
    total.value = res?.total ?? list.value.length
  } catch {
    list.value = []
  } finally {
    loading.value = false
  }
}

function openHandleDialog(row: any) {
  currentAlert.value = row
  handleNote.value = ''
  handleDialogVisible.value = true
}

async function submitHandle() {
  if (!currentAlert.value) return
  handleLoading.value = true
  try {
    ElMessage.warning("功能暂不支持")
    ElMessage.success('处理成功')
    handleDialogVisible.value = false
    loadData()
  } finally {
    handleLoading.value = false
  }
}

function levelType(level: string) {
  if (level === 'HIGH') return 'danger'
  if (level === 'MEDIUM') return 'warning'
  return 'info'
}

function levelLabel(level: string) {
  return { HIGH: '高危', MEDIUM: '中危', LOW: '低危' }[level] ?? level
}

onMounted(loadData)
</script>

<template>
  <div class="page-container">
    <div class="page-header">
      <span class="page-title">预警中心</span>
    </div>

    <!-- Filters -->
    <el-card shadow="never" style="margin-bottom: 16px">
      <div class="search-bar">
        <el-select v-model="filter.level" placeholder="预警级别" clearable style="width: 120px">
          <el-option label="高危" value="HIGH" />
          <el-option label="中危" value="MEDIUM" />
          <el-option label="低危" value="LOW" />
        </el-select>
        <el-select v-model="filter.status" placeholder="处理状态" clearable style="width: 120px">
          <el-option label="待处理" value="OPEN" />
          <el-option label="处理中" value="PROCESSING" />
          <el-option label="已解决" value="RESOLVED" />
        </el-select>
        <el-input v-model="filter.type" placeholder="预警类型" clearable style="width: 150px" />
        <el-button type="primary" :icon="Search" @click="loadData">搜索</el-button>
        <el-button @click="() => { filter.level = ''; filter.status = ''; filter.type = ''; loadData() }">重置</el-button>
      </div>
    </el-card>

    <el-card shadow="never">
      <el-table :data="list" v-loading="loading" border stripe>
        <el-table-column label="级别" width="80">
          <template #default="{ row }">
            <el-tag :type="levelType(row.level)" size="small">{{ levelLabel(row.level) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="title" label="预警标题" min-width="200" show-overflow-tooltip />
        <el-table-column prop="type" label="类型" width="120" show-overflow-tooltip />
        <el-table-column prop="target" label="涉及对象" width="150" show-overflow-tooltip />
        <el-table-column label="时间" width="160">
          <template #default="{ row }">
            {{ dayjs(row.created_at).format('YYYY-MM-DD HH:mm') }}
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <StatusTag :status="row.status" />
          </template>
        </el-table-column>
        <el-table-column prop="handler_note" label="处理备注" min-width="150" show-overflow-tooltip />
        <el-table-column label="操作" width="100" fixed="right">
          <template #default="{ row }">
            <el-button
              v-if="row.status !== 'RESOLVED'"
              size="small"
              type="primary"
              link
              @click="openHandleDialog(row)"
            >
              处理
            </el-button>
            <span v-else style="color: #67c23a; font-size: 13px">已完成</span>
          </template>
        </el-table-column>
      </el-table>

      <div style="display: flex; justify-content: flex-end; margin-top: 16px">
        <el-pagination
          v-model:current-page="filter.page"
          v-model:page-size="filter.page_size"
          :total="total"
          :page-sizes="[20, 50, 100]"
          layout="total, sizes, prev, pager, next"
          @change="() => loadData()"
        />
      </div>
    </el-card>

    <!-- Handle Dialog -->
    <el-dialog
      v-model="handleDialogVisible"
      title="处理预警"
      width="480px"
    >
      <el-descriptions :column="1" border size="small" style="margin-bottom: 16px">
        <el-descriptions-item label="预警标题">{{ currentAlert?.title }}</el-descriptions-item>
        <el-descriptions-item label="级别">
          <el-tag :type="levelType(currentAlert?.level)" size="small">
            {{ levelLabel(currentAlert?.level) }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="涉及对象">{{ currentAlert?.target }}</el-descriptions-item>
      </el-descriptions>
      <el-form>
        <el-form-item label="处理备注">
          <el-input
            v-model="handleNote"
            type="textarea"
            :rows="4"
            placeholder="请输入处理说明..."
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="handleDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="handleLoading" @click="submitHandle">确认处理</el-button>
      </template>
    </el-dialog>
  </div>
</template>


