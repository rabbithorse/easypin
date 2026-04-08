<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { getFundParams, updateFundParam } from "@/api/ops"
import { ElMessage } from 'element-plus'
import type { FormInstance } from 'element-plus'
import dayjs from 'dayjs'

import { Search } from '@element-plus/icons-vue'
const loading = ref(false)
const list = ref<any[]>([])
const total = ref(0)

const filter = reactive({
  province: '',
  city: '',
  page: 1,
  page_size: 20,
})

// Edit dialog
const dialogVisible = ref(false)
const editRow = ref<any>(null)
const formRef = ref<FormInstance>()
const form = reactive({
  avg_wage: 0,
  levy_rate: 0,
  reduction_coefficient: 0,
  policy_doc_url: '',
})
const formLoading = ref(false)

// History
const historyVisible = ref(false)
const historyList = ref<any[]>([])
const historyLoading = ref(false)

async function loadData() {
  loading.value = true
  try {
    const res: any = await getFundParams(filter)
    list.value = res?.items ?? res ?? []
    total.value = res?.total ?? list.value.length
  } catch {
    list.value = []
  } finally {
    loading.value = false
  }
}

function openEdit(row: any) {
  editRow.value = row
  Object.assign(form, {
    avg_wage: row.avg_wage,
    levy_rate: row.levy_rate,
    reduction_coefficient: row.reduction_coefficient ?? 1,
    policy_doc_url: row.policy_doc_url ?? '',
  })
  dialogVisible.value = true
}

async function submitEdit() {
  formLoading.value = true
  try {
    await updateFundParam(editRow.value.id, form)
    ElMessage.success('更新成功')
    dialogVisible.value = false
    loadData()
  } finally {
    formLoading.value = false
  }
}

async function openHistory(row: any) {
  historyLoading.value = true
  historyVisible.value = true
  try {
    ElMessage.warning("功能暂不支持"); historyLoading.value = false; return
    historyList.value = res?.items ?? res ?? []
  } finally {
    historyLoading.value = false
  }
}

onMounted(loadData)
</script>

<template>
  <div class="page-container">
    <div class="page-header">
      <span class="page-title">残保金参数管理</span>
    </div>

    <el-card shadow="never" style="margin-bottom: 16px">
      <div class="search-bar">
        <el-input v-model="filter.province" placeholder="省份" clearable style="width: 130px" />
        <el-input v-model="filter.city" placeholder="城市" clearable style="width: 130px" />
        <el-button type="primary" :icon="Search" @click="() => { filter.page = 1; loadData() }">搜索</el-button>
        <el-button @click="() => { filter.province = ''; filter.city = ''; filter.page = 1; loadData() }">重置</el-button>
      </div>
    </el-card>

    <el-card shadow="never">
      <el-table :data="list" v-loading="loading" border stripe>
        <el-table-column prop="province" label="省份" width="120" />
        <el-table-column prop="city" label="城市" width="120" />
        <el-table-column label="上年度平均工资" width="150">
          <template #default="{ row }">
            ¥ {{ row.avg_wage?.toLocaleString() ?? '-' }}
          </template>
        </el-table-column>
        <el-table-column label="征收比例" width="100">
          <template #default="{ row }">
            {{ ((row.levy_rate ?? 0) * 100).toFixed(1) }}%
          </template>
        </el-table-column>
        <el-table-column label="减免系数" width="100">
          <template #default="{ row }">
            {{ row.reduction_coefficient ?? 1 }}
          </template>
        </el-table-column>
        <el-table-column label="最后更新" width="150">
          <template #default="{ row }">
            {{ row.updated_at ? dayjs(row.updated_at).format('YYYY-MM-DD') : '-' }}
          </template>
        </el-table-column>
        <el-table-column label="政策文件" min-width="150">
          <template #default="{ row }">
            <el-link
              v-if="row.policy_doc_url"
              :href="row.policy_doc_url"
              type="primary"
              target="_blank"
            >查看文件</el-link>
            <span v-else style="color: #aaa">暂无</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="140" fixed="right">
          <template #default="{ row }">
            <el-button size="small" link type="primary" @click="openEdit(row)">编辑</el-button>
            <el-button size="small" link type="info" @click="openHistory(row)">变更历史</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div style="display: flex; justify-content: flex-end; margin-top: 16px">
        <el-pagination
          v-model:current-page="filter.page"
          v-model:page-size="filter.page_size"
          :total="total"
          layout="total, sizes, prev, pager, next"
          @change="loadData"
        />
      </div>
    </el-card>

    <!-- Edit Dialog -->
    <el-dialog v-model="dialogVisible" title="编辑残保金参数" width="480px">
      <div v-if="editRow" style="margin-bottom: 16px; color: #666">
        <el-tag>{{ editRow.province }}</el-tag>
        <span style="margin: 0 8px">·</span>
        <el-tag type="info">{{ editRow.city }}</el-tag>
      </div>
      <el-form ref="formRef" :model="form" label-width="120px">
        <el-form-item label="上年度平均工资">
          <el-input-number
            v-model="form.avg_wage"
            :min="0"
            :max="1000000"
            :step="1000"
            :precision="0"
            style="width: 100%"
          />
          <span style="margin-left: 8px; color: #888; font-size: 12px">元/年</span>
        </el-form-item>
        <el-form-item label="征收比例">
          <el-input-number
            v-model="form.levy_rate"
            :min="0"
            :max="1"
            :step="0.001"
            :precision="3"
            style="width: 100%"
          />
          <span style="margin-left: 8px; color: #888; font-size: 12px">（如 0.015 = 1.5%）</span>
        </el-form-item>
        <el-form-item label="减免系数">
          <el-input-number
            v-model="form.reduction_coefficient"
            :min="0"
            :max="1"
            :step="0.1"
            :precision="2"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="政策文件链接">
          <el-input v-model="form.policy_doc_url" placeholder="https://..." />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="formLoading" @click="submitEdit">保存</el-button>
      </template>
    </el-dialog>

    <!-- History Dialog -->
    <el-dialog v-model="historyVisible" title="参数变更历史" width="600px">
      <el-table :data="historyList" v-loading="historyLoading" border stripe size="small">
        <el-table-column label="变更时间" width="150">
          <template #default="{ row }">{{ dayjs(row.created_at).format('YYYY-MM-DD HH:mm') }}</template>
        </el-table-column>
        <el-table-column prop="field" label="字段" width="130" />
        <el-table-column prop="old_value" label="旧值" width="100" />
        <el-table-column prop="new_value" label="新值" width="100" />
        <el-table-column prop="operator" label="操作员" width="100" />
      </el-table>
    </el-dialog>
  </div>
</template>


