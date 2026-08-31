<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { getTickets, getTicket, replyTicket, assignTicket } from "@/api/tickets"
import { getAdmins } from '@/api/system'
import StatusTag from '@/components/StatusTag.vue'
import { ElMessage } from 'element-plus'
import dayjs from 'dayjs'

import { Search } from '@element-plus/icons-vue'
const loading = ref(false)
const list = ref<any[]>([])
const total = ref(0)
const admins = ref<any[]>([])

const filter = reactive({
  status: '',
  source: '',
  type: '',
  urgency: '',
  page: 1,
  page_size: 20,
})

// Drawer
const drawerVisible = ref(false)
const currentTicket = ref<any>(null)
const ticketDetail = ref<any>(null)
const replyContent = ref('')
const replyLoading = ref(false)
const assignAdminId = ref('')

const urgencyMap: Record<string, { type: string; label: string }> = {
  HIGH: { type: 'danger', label: '紧急' },
  MEDIUM: { type: 'warning', label: '一般' },
  LOW: { type: 'info', label: '低优' },
}

const sourceMap: Record<string, string> = {
  C: '求职者',
  B: '企业',
}

async function loadData() {
  loading.value = true
  try {
    const res: any = await getTickets(filter)
    list.value = res?.items ?? res ?? []
    total.value = res?.total ?? list.value.length
  } catch {
    list.value = []
  } finally {
    loading.value = false
  }
}

async function loadAdmins() {
  try {
    const res: any = await getAdmins({ page_size: 100 })
    admins.value = res?.items ?? res ?? []
  } catch {
    admins.value = []
  }
}

async function openDrawer(ticket: any) {
  currentTicket.value = ticket
  replyContent.value = ''
  assignAdminId.value = ticket.assignee_id ?? ''
  drawerVisible.value = true
  try {
    ticketDetail.value = await getTicket(ticket.id) as any
  } catch {
    ticketDetail.value = ticket
  }
}

async function submitReply() {
  if (!replyContent.value.trim()) {
    ElMessage.warning('请输入回复内容')
    return
  }
  replyLoading.value = true
  try {
    await replyTicket(currentTicket.value.id, replyContent.value)
    ElMessage.success('回复成功')
    replyContent.value = ''
    // Refresh detail
    ticketDetail.value = await getTicket(currentTicket.value.id) as any
    loadData()
  } finally {
    replyLoading.value = false
  }
}

async function handleResolve() {
  try {
    ElMessage.warning("功能暂不支持")
    ElMessage.success('已解决')
    drawerVisible.value = false
    loadData()
  } catch {}
}

async function handleClose() {
  try {
    ElMessage.warning("功能暂不支持")
    ElMessage.success('已关闭')
    drawerVisible.value = false
    loadData()
  } catch {}
}

async function handleAssign() {
  if (!assignAdminId.value) return
  try {
    await assignTicket(currentTicket.value.id, assignAdminId.value)
    ElMessage.success('已分配')
    loadData()
  } catch {}
}

onMounted(() => {
  loadData()
  loadAdmins()
})
</script>

<template>
  <div class="page-container">
    <div class="page-header">
      <span class="page-title">客服工单</span>
    </div>

    <el-card shadow="never" style="margin-bottom: 16px">
      <div class="search-bar">
        <el-select v-model="filter.status" placeholder="状态" clearable style="width: 110px">
          <el-option label="待处理" value="OPEN" />
          <el-option label="处理中" value="PROCESSING" />
          <el-option label="已解决" value="RESOLVED" />
          <el-option label="已关闭" value="CLOSED" />
        </el-select>
        <el-select v-model="filter.source" placeholder="来源" clearable style="width: 100px">
          <el-option label="求职者" value="C" />
          <el-option label="企业" value="B" />
        </el-select>
        <el-select v-model="filter.urgency" placeholder="紧急程度" clearable style="width: 110px">
          <el-option label="紧急" value="HIGH" />
          <el-option label="一般" value="MEDIUM" />
          <el-option label="低优" value="LOW" />
        </el-select>
        <el-input v-model="filter.type" placeholder="工单类型" clearable style="width: 130px" />
        <el-button type="primary" :icon="Search" @click="() => { filter.page = 1; loadData() }">搜索</el-button>
        <el-button @click="() => { filter.status = ''; filter.source = ''; filter.urgency = ''; filter.type = ''; filter.page = 1; loadData() }">重置</el-button>
      </div>
    </el-card>

    <el-card shadow="never">
      <el-table :data="list" v-loading="loading" border stripe>
        <el-table-column prop="title" label="工单标题" min-width="200" show-overflow-tooltip>
          <template #default="{ row }">
            <el-button link type="primary" @click="openDrawer(row)">{{ row.title }}</el-button>
          </template>
        </el-table-column>
        <el-table-column label="来源" width="90">
          <template #default="{ row }">
            <el-tag :type="row.source === 'C' ? 'primary' : 'warning'" size="small">
              {{ sourceMap[row.source] ?? row.source }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="type" label="类型" width="110" show-overflow-tooltip />
        <el-table-column label="紧急程度" width="100">
          <template #default="{ row }">
            <el-tag :type="(urgencyMap[row.urgency]?.type as any)" size="small">
              {{ urgencyMap[row.urgency]?.label ?? row.urgency }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }"><StatusTag :status="row.status" /></template>
        </el-table-column>
        <el-table-column label="创建时间" width="150">
          <template #default="{ row }">{{ dayjs(row.created_at).format('YYYY-MM-DD HH:mm') }}</template>
        </el-table-column>
        <el-table-column prop="assignee_name" label="处理人" width="100" />
        <el-table-column label="操作" width="80" fixed="right">
          <template #default="{ row }">
            <el-button size="small" link type="primary" @click="openDrawer(row)">处理</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div style="display: flex; justify-content: flex-end; margin-top: 16px">
        <el-pagination
          v-model:current-page="filter.page"
          v-model:page-size="filter.page_size"
          :total="total"
          layout="total, sizes, prev, pager, next"
          @change="() => loadData()"
        />
      </div>
    </el-card>

    <!-- Ticket Drawer -->
    <el-drawer
      v-model="drawerVisible"
      title="工单详情"
      size="560px"
      direction="rtl"
    >
      <template v-if="ticketDetail || currentTicket">
        <div style="padding: 0 4px">
          <!-- Basic Info -->
          <el-descriptions :column="2" border size="small" style="margin-bottom: 16px">
            <el-descriptions-item label="工单标题" :span="2">
              {{ (ticketDetail ?? currentTicket).title }}
            </el-descriptions-item>
            <el-descriptions-item label="来源">
              <el-tag :type="(ticketDetail ?? currentTicket).source === 'C' ? 'primary' : 'warning'" size="small">
                {{ sourceMap[(ticketDetail ?? currentTicket).source] ?? (ticketDetail ?? currentTicket).source }}
              </el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="状态">
              <StatusTag :status="(ticketDetail ?? currentTicket).status" />
            </el-descriptions-item>
            <el-descriptions-item label="提交者">{{ (ticketDetail ?? currentTicket).user_name ?? '-' }}</el-descriptions-item>
            <el-descriptions-item label="紧急程度">
              <el-tag :type="(urgencyMap[(ticketDetail ?? currentTicket).urgency]?.type as any)" size="small">
                {{ urgencyMap[(ticketDetail ?? currentTicket).urgency]?.label }}
              </el-tag>
            </el-descriptions-item>
          </el-descriptions>

          <!-- Assign -->
          <div style="display: flex; gap: 8px; margin-bottom: 16px; align-items: center">
            <span style="font-size: 13px; color: #666; white-space: nowrap">分配给：</span>
            <el-select v-model="assignAdminId" placeholder="选择处理人" style="flex: 1" clearable>
              <el-option
                v-for="admin in admins"
                :key="admin.id"
                :label="admin.name"
                :value="admin.id"
              />
            </el-select>
            <el-button type="primary" size="small" @click="handleAssign">分配</el-button>
          </div>

          <!-- Conversation -->
          <div style="font-weight: 600; margin-bottom: 8px">对话记录</div>
          <div
            style="background: #f8f9fa; border-radius: 8px; padding: 12px; min-height: 200px; max-height: 300px; overflow-y: auto; margin-bottom: 16px"
          >
            <div
              v-for="(msg, i) in (ticketDetail?.messages ?? (currentTicket ? [{ role: 'USER', content: currentTicket.description, created_at: currentTicket.created_at }] : []))"
              :key="i"
              style="margin-bottom: 12px"
            >
              <div style="display: flex; justify-content: space-between; font-size: 11px; color: #aaa; margin-bottom: 4px">
                <span>{{ msg.role === 'ADMIN' ? '客服' : '用户' }}</span>
                <span>{{ dayjs(msg.created_at).format('MM-DD HH:mm') }}</span>
              </div>
              <div
                :style="{
                  background: msg.role === 'ADMIN' ? '#e8f4ff' : '#fff',
                  border: '1px solid ' + (msg.role === 'ADMIN' ? '#bde0ff' : '#e0e0e0'),
                  borderRadius: '6px',
                  padding: '8px 12px',
                  fontSize: '13px',
                  lineHeight: '1.6'
                }"
              >{{ msg.content }}</div>
            </div>
          </div>

          <!-- Reply -->
          <div style="margin-bottom: 12px">
            <el-input
              v-model="replyContent"
              type="textarea"
              :rows="4"
              placeholder="输入回复内容..."
            />
          </div>
          <div style="display: flex; gap: 8px">
            <el-button type="primary" :loading="replyLoading" @click="submitReply" style="flex: 1">回复</el-button>
            <el-button
              v-if="(ticketDetail ?? currentTicket)?.status !== 'RESOLVED'"
              type="success"
              @click="handleResolve"
            >标记解决</el-button>
            <el-button
              v-if="(ticketDetail ?? currentTicket)?.status !== 'CLOSED'"
              type="info"
              @click="handleClose"
            >关闭工单</el-button>
          </div>
        </div>
      </template>
    </el-drawer>
  </div>
</template>


