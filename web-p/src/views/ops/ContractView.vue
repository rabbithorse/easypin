<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { getContracts } from "@/api/ops"
import { ElMessage } from 'element-plus'
import dayjs from 'dayjs'

import { Search, Download } from '@element-plus/icons-vue'
const loading = ref(false)
const list = ref<any[]>([])
const total = ref(0)
const exportLoading = ref(false)

const filter = reactive({
  user_name: '',
  company_name: '',
  job_title: '',
  date_range: [] as string[],
  page: 1,
  page_size: 20,
})

async function loadData() {
  loading.value = true
  try {
    const params: any = { ...filter }
    if (filter.date_range?.length === 2) {
      params.start_date = filter.date_range[0]
      params.end_date = filter.date_range[1]
    }
    delete params.date_range
    const res: any = await getContracts(params)
    list.value = res?.items ?? res ?? []
    total.value = res?.total ?? list.value.length
  } catch {
    list.value = []
  } finally {
    loading.value = false
  }
}

function handleExport() {
  ElMessage.warning('导出功能暂未开放')
}

onMounted(loadData)
</script>

<template>
  <div class="page-container">
    <div class="page-header">
      <span class="page-title">录用合同管理</span>
      <el-button
        type="success"
        :icon="Download"
        :loading="exportLoading"
        @click="handleExport"
      >导出</el-button>
    </div>

    <el-card shadow="never" style="margin-bottom: 16px">
      <div class="search-bar">
        <el-input v-model="filter.user_name" placeholder="求职者姓名" clearable style="width: 140px" />
        <el-input v-model="filter.company_name" placeholder="企业名称" clearable style="width: 160px" />
        <el-input v-model="filter.job_title" placeholder="岗位名称" clearable style="width: 140px" />
        <el-date-picker
          v-model="filter.date_range"
          type="daterange"
          value-format="YYYY-MM-DD"
          range-separator="至"
          start-placeholder="签约开始"
          end-placeholder="签约结束"
          style="width: 260px"
        />
        <el-button type="primary" :icon="Search" @click="() => { filter.page = 1; loadData() }">搜索</el-button>
        <el-button @click="() => { filter.user_name = ''; filter.company_name = ''; filter.job_title = ''; filter.date_range = []; filter.page = 1; loadData() }">重置</el-button>
      </div>
    </el-card>

    <el-card shadow="never">
      <el-table :data="list" v-loading="loading" border stripe>
        <el-table-column label="求职者" width="130">
          <template #default="{ row }">
            <div>{{ row.user_name }}</div>
            <div style="font-size: 11px; color: #aaa">{{ row.user_phone }}</div>
          </template>
        </el-table-column>
        <el-table-column label="企业" width="160" show-overflow-tooltip>
          <template #default="{ row }">{{ row.company_name }}</template>
        </el-table-column>
        <el-table-column prop="job_title" label="岗位" width="150" show-overflow-tooltip />
        <el-table-column label="签约时间" width="150">
          <template #default="{ row }">
            {{ row.signed_at ? dayjs(row.signed_at).format('YYYY-MM-DD HH:mm') : '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="template_version" label="模板版本" width="110" />
        <el-table-column label="合同文件" width="120">
          <template #default="{ row }">
            <el-link
              v-if="row.file_url"
              :href="row.file_url"
              type="primary"
              target="_blank"
              :icon="Download"
            >下载</el-link>
            <span v-else style="color: #aaa">暂无</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag
              :type="row.status === 'CONFIRMED' ? 'success' : row.status === 'CANCELLED' ? 'danger' : 'warning'"
              size="small"
            >
              {{ row.status === 'CONFIRMED' ? '已确认' : row.status === 'CANCELLED' ? '已取消' : '待确认' }}
            </el-tag>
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
  </div>
</template>


