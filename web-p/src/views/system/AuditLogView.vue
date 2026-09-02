<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { getAuditLogs } from "@/api/system"
import { ElMessage } from 'element-plus'
import dayjs from 'dayjs'

import { Search, Download } from '@element-plus/icons-vue'
const activeTab = ref('audit')
const loading = ref(false)
const list = ref<any[]>([])
const total = ref(0)
const exportLoading = ref(false)

const filter = reactive({
  date_range: [] as string[],
  admin: '',
  action_type: '',
  page: 1,
  page_size: 20,
})

const sensLoading = ref(false)
const sensList = ref<any[]>([])
const sensTotal = ref(0)
const sensFilter = reactive({
  date_range: [] as string[],
  admin: '',
  page: 1,
  page_size: 20,
})

async function loadSensitiveLogs() {
  sensLoading.value = true
  try {
    const params: any = { ...sensFilter }
    if (sensFilter.date_range?.length === 2) {
      params.start_date = sensFilter.date_range[0]
      params.end_date = sensFilter.date_range[1]
    }
    delete params.date_range
    const res: any = await getAuditLogs({ ...params, type: 'sensitive' })
    sensList.value = res?.items ?? res ?? []
    sensTotal.value = res?.total ?? sensList.value.length
  } catch {
    sensList.value = []
  } finally {
    sensLoading.value = false
  }
}


async function loadAuditLogs() {
  loading.value = true
  try {
    const params: any = { ...filter }
    if (filter.date_range?.length === 2) {
      params.start_date = filter.date_range[0]
      params.end_date = filter.date_range[1]
    }
    delete params.date_range
    const res: any = await getAuditLogs(params)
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

function handleTabChange(tab: string) {
  if (tab === 'sensitive' && !sensList.value.length) {
    loadSensitiveLogs()
  }
}

onMounted(loadAuditLogs)
</script>

<template>
  <div class="page-container">
    <div class="page-header">
      <span class="page-title">操作日志</span>
      <el-button
        type="success"
        :icon="Download"
        :loading="exportLoading"
        @click="handleExport"
      >导出 CSV</el-button>
    </div>

    <el-tabs v-model="activeTab" @tab-change="handleTabChange">
      <!-- Audit Logs -->
      <el-tab-pane label="操作日志" name="audit">
        <el-card shadow="never" style="margin-bottom: 16px">
          <div class="search-bar">
            <el-date-picker
              v-model="filter.date_range"
              type="daterange"
              value-format="YYYY-MM-DD"
              range-separator="至"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              style="width: 260px"
            />
            <el-input v-model="filter.admin" placeholder="操作员" clearable style="width: 130px" />
            <el-select v-model="filter.action_type" placeholder="操作类型" clearable style="width: 140px">
              <el-option label="创建" value="CREATE" />
              <el-option label="更新" value="UPDATE" />
              <el-option label="删除" value="DELETE" />
              <el-option label="审核" value="AUDIT" />
              <el-option label="登录" value="LOGIN" />
              <el-option label="导出" value="EXPORT" />
            </el-select>
            <el-button type="primary" :icon="Search" @click="() => { filter.page = 1; loadAuditLogs() }">搜索</el-button>
            <el-button @click="() => { filter.date_range = []; filter.admin = ''; filter.action_type = ''; filter.page = 1; loadAuditLogs() }">重置</el-button>
          </div>
        </el-card>

        <el-card shadow="never">
          <el-table :data="list" v-loading="loading" border stripe>
            <el-table-column label="操作时间" width="160">
              <template #default="{ row }">{{ dayjs(row.created_at).format('YYYY-MM-DD HH:mm:ss') }}</template>
            </el-table-column>
            <el-table-column prop="admin_name" label="操作员" width="110" />
            <el-table-column label="操作类型" width="100">
              <template #default="{ row }">
                <el-tag
                  :type="row.action_type === 'DELETE' ? 'danger' : row.action_type === 'CREATE' ? 'success' : 'primary'"
                  size="small"
                >{{ row.action_type }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="target_type" label="对象类型" width="110" />
            <el-table-column prop="target_id" label="对象ID" width="200" show-overflow-tooltip />
            <el-table-column prop="description" label="操作描述" min-width="200" show-overflow-tooltip />
            <el-table-column prop="ip" label="IP地址" width="130" />
          </el-table>

          <div style="display: flex; justify-content: flex-end; margin-top: 16px">
            <el-pagination
              v-model:current-page="filter.page"
              v-model:page-size="filter.page_size"
              :total="total"
              layout="total, sizes, prev, pager, next"
              @change="() => loadAuditLogs()"
            />
          </div>
        </el-card>
      </el-tab-pane>

      <!-- Sensitive Access Logs -->
      <el-tab-pane label="敏感数据访问" name="sensitive">
        <el-card shadow="never" style="margin-bottom: 16px">
          <div class="search-bar">
            <el-date-picker
              v-model="sensFilter.date_range"
              type="daterange"
              value-format="YYYY-MM-DD"
              range-separator="至"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              style="width: 260px"
            />
            <el-input v-model="sensFilter.admin" placeholder="操作员" clearable style="width: 130px" />
            <el-button type="primary" :icon="Search" @click="() => { sensFilter.page = 1; loadSensitiveLogs() }">搜索</el-button>
          </div>
        </el-card>

        <el-card shadow="never">
          <el-table :data="sensList" v-loading="sensLoading" border stripe>
            <el-table-column label="访问时间" width="160">
              <template #default="{ row }">{{ dayjs(row.created_at).format('YYYY-MM-DD HH:mm:ss') }}</template>
            </el-table-column>
            <el-table-column prop="admin_name" label="操作员" width="110" />
            <el-table-column prop="data_type" label="数据类型" width="130" />
            <el-table-column prop="target_user" label="被访问用户" width="130" />
            <el-table-column prop="reason" label="访问原因" min-width="200" show-overflow-tooltip />
            <el-table-column prop="ip" label="IP地址" width="130" />
          </el-table>

          <div style="display: flex; justify-content: flex-end; margin-top: 16px">
            <el-pagination
              v-model:current-page="sensFilter.page"
              v-model:page-size="sensFilter.page_size"
              :total="sensTotal"
              layout="total, sizes, prev, pager, next"
              @change="() => loadSensitiveLogs()"
            />
          </div>
        </el-card>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>


