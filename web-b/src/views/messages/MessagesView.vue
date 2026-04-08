<template>
  <div class="messages-layout">
    <!-- Left: Conversation List -->
    <div class="conv-panel">
      <div class="conv-header">
        <span class="panel-title">消息中心</span>
        <el-badge :value="totalUnread > 0 ? totalUnread : ''" :max="99" />
      </div>
      <div class="conv-search">
        <el-input v-model="searchKeyword" placeholder="搜索候选人、职位" size="small" clearable>
          <template #prefix><el-icon><Search /></el-icon></template>
        </el-input>
        <el-radio-group v-model="convSort" size="small" style="margin-top:8px;">
          <el-radio-button value="latest">最新</el-radio-button>
          <el-radio-button value="unread">未读优先</el-radio-button>
        </el-radio-group>
      </div>

      <div v-loading="listLoading" class="conv-list" ref="convListEl">
        <div
          v-for="conv in filteredConvs"
          :key="conv.id"
          class="conv-item"
          :class="{ active: activeId === conv.id, unread: conv.unread_count > 0 }"
          @click="selectConv(conv)"
        >
          <div class="conv-avatar">{{ (conv.candidate_name || conv.user?.name || '?').charAt(0) }}</div>
          <div class="conv-info">
            <div class="conv-top">
              <span class="conv-name">{{ maskName(conv.candidate_name || conv.user?.name) }}</span>
              <span class="conv-time">{{ formatTime(conv.last_message_time || conv.last_message_at) }}</span>
            </div>
            <div class="conv-sub">
              <span class="conv-job">{{ conv.job_title || conv.job?.title }}</span>
            </div>
            <div class="conv-last">
              {{ conv.last_message || conv.last_message?.content || '暂无消息' }}
            </div>
          </div>
          <el-badge v-if="conv.unread_count > 0" :value="conv.unread_count" :max="99" class="unread-badge" />
        </div>
        <div v-if="!listLoading && filteredConvs.length === 0" class="conv-empty">
          <el-empty description="暂无消息" :image-size="80" />
        </div>
      </div>
    </div>

    <!-- Right: Chat Area -->
    <div class="chat-area">
      <template v-if="activeConv">
        <!-- Chat Header -->
        <div class="chat-header">
          <div class="chat-header-info">
            <div class="chat-avatar">{{ (activeConv.candidate_name || activeConv.user?.name || '?').charAt(0) }}</div>
            <div>
              <div class="chat-name">
                {{ maskName(activeConv.candidate_name || activeConv.user?.name) }}
                <span class="chat-job-tag">{{ activeConv.job_title || activeConv.job?.title }}</span>
              </div>
              <div v-if="activeConv.candidate_accessibility && activeConv.candidate_accessibility.sign_language" class="a11y-hint">
                <el-icon><WarningFilled /></el-icon>提醒：此候选人需要手语翻译支持
              </div>
            </div>
          </div>
          <div style="display:flex; gap:8px;">
            <el-button size="small" text @click="viewApplication">查看简历</el-button>
            <el-button size="small" type="warning" plain @click="openInterviewDialog">邀约面试</el-button>
          </div>
        </div>

        <div class="chat-body-wrap">
          <!-- Messages -->
          <div class="msg-area" ref="msgAreaEl" v-loading="msgLoading">
            <template v-for="(msg, idx) in messages" :key="msg.id">
              <div v-if="shouldShowTime(idx)" class="msg-time-sep">{{ formatMsgTime(msg.created_at) }}</div>
              <div
                class="msg-row"
                :class="isHrMsg(msg) ? 'msg-right' : 'msg-left'"
              >
                <div v-if="!isHrMsg(msg)" class="msg-avatar other">
                  {{ (activeConv.candidate_name || activeConv.user?.name || '?').charAt(0) }}
                </div>
                <div class="msg-bubble-wrap">
                  <div class="msg-bubble" :class="isHrMsg(msg) ? 'bubble-right' : 'bubble-left'">
                    <template v-if="msg.type === 'INTERVIEW_INVITE'">
                      <div style="font-weight:600; margin-bottom:4px;">面试邀请</div>
                      <div style="font-size:13px;">{{ msg.content }}</div>
                    </template>
                    <template v-else>{{ msg.content }}</template>
                  </div>
                </div>
                <div v-if="isHrMsg(msg)" class="msg-avatar self">HR</div>
              </div>
            </template>
            <div v-if="!msgLoading && messages.length === 0" class="msg-empty">
              发送第一条消息，开始与求职者沟通
            </div>
            <div ref="msgBottomEl" style="height:1px;" />
          </div>

          <!-- Candidate Info Sidebar -->
          <div class="cand-sidebar">
            <div class="cs-section">
              <div class="cs-title">候选人信息</div>
              <div class="cs-name">{{ maskName(activeConv.candidate_name || activeConv.user?.name) }}</div>
              <div style="margin:6px 0;">
                <el-tag v-for="t in (activeConv.candidate_disability_types || [])" :key="t" size="small" type="warning" style="margin:2px;">
                  {{ disabilityLabel(t) }}
                </el-tag>
              </div>
              <div class="cs-field"><span class="cs-label">学历</span>{{ eduLabel(activeConv.candidate_education) }}</div>
              <div class="cs-field"><span class="cs-label">申请职位</span>{{ activeConv.job_title || activeConv.job?.title }}</div>
              <div class="cs-field"><span class="cs-label">状态</span>
                <StatusBadge :status="activeConv.application_status || 'CHATTED'" size="small" />
              </div>
            </div>
            <div class="cs-section" v-if="activeConv.candidate_accessibility">
              <div class="cs-title">无障碍需求</div>
              <div v-if="activeConv.candidate_accessibility.sign_language" class="cs-need important">🤟 需要手语翻译</div>
              <div v-if="activeConv.candidate_accessibility.wheelchair" class="cs-need">♿ 无障碍通道</div>
              <div v-if="activeConv.candidate_accessibility.screen_reader" class="cs-need">🖥️ 屏幕阅读器</div>
              <div v-if="!activeConv.candidate_accessibility.sign_language && !activeConv.candidate_accessibility.wheelchair && !activeConv.candidate_accessibility.screen_reader" class="cs-need none">暂无特殊需求</div>
            </div>
            <div class="cs-section">
              <el-button style="width:100%;" plain size="small" @click="viewApplication">查看完整简历</el-button>
            </div>
          </div>
        </div>

        <!-- Quick Phrases + Input -->
        <div class="input-zone">
          <div class="quick-bar">
            <el-dropdown @command="usePhrase" trigger="click">
              <el-button size="small" plain>
                <el-icon><ChatLineRound /></el-icon>快捷用语
              </el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item disabled style="color:#aaa;font-size:11px;pointer-events:none;">— 主动咨询类 —</el-dropdown-item>
                  <el-dropdown-item v-for="p in phraseGroups.inquiry" :key="p" :command="p">{{ p.slice(0,30) }}{{ p.length>30?'...':'' }}</el-dropdown-item>
                  <el-dropdown-item disabled style="color:#aaa;font-size:11px;pointer-events:none;">— 面试协调类 —</el-dropdown-item>
                  <el-dropdown-item v-for="p in phraseGroups.interview" :key="p" :command="p">{{ p.slice(0,30) }}{{ p.length>30?'...':'' }}</el-dropdown-item>
                  <el-dropdown-item disabled style="color:#aaa;font-size:11px;pointer-events:none;">— 后续跟进类 —</el-dropdown-item>
                  <el-dropdown-item v-for="p in phraseGroups.followup" :key="p" :command="p">{{ p.slice(0,30) }}{{ p.length>30?'...':'' }}</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
            <el-button size="small" plain @click="openInterviewDialog">
              <el-icon><Calendar /></el-icon>发送面试邀约
            </el-button>
          </div>
          <div class="input-area">
            <el-input
              v-model="inputText"
              type="textarea"
              :rows="3"
              placeholder="输入消息，Ctrl+Enter 发送"
              resize="none"
              @keydown.ctrl.enter.prevent="sendMessage"
              @keydown.meta.enter.prevent="sendMessage"
            />
            <div class="input-actions">
              <span class="char-count">{{ inputText.length }}/500</span>
              <el-button type="primary" :loading="sending" :disabled="!inputText.trim()" @click="sendMessage">发送</el-button>
            </div>
          </div>
        </div>
      </template>

      <!-- No conversation selected -->
      <div v-else class="chat-empty">
        <div style="font-size:60px;margin-bottom:16px;">💬</div>
        <el-empty description="选择一个对话开始聊天" :image-size="0" />
      </div>
    </div>

    <!-- Interview Dialog -->
    <el-dialog v-model="interviewDialogVisible" title="发送面试邀约" width="520px">
      <el-form :model="interviewForm" label-width="110px">
        <el-form-item label="面试方式">
          <el-radio-group v-model="interviewForm.type">
            <el-radio value="ONSITE">现场</el-radio>
            <el-radio value="VIDEO">视频</el-radio>
            <el-radio value="PHONE">电话</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="面试时间">
          <el-date-picker v-model="interviewForm.scheduled_at" type="datetime" placeholder="选择面试时间" style="width:100%;" :disabled-date="(d: Date) => d < new Date()" />
        </el-form-item>
        <el-form-item v-if="interviewForm.type === 'ONSITE'" label="面试地点">
          <el-input v-model="interviewForm.location" placeholder="请输入详细地址" />
        </el-form-item>
        <el-form-item v-if="interviewForm.type === 'VIDEO'" label="会议链接">
          <el-input v-model="interviewForm.meeting_link" placeholder="腾讯会议/Zoom链接" />
        </el-form-item>
        <el-form-item label="无障碍安排">
          <el-input v-model="interviewForm.accessibility_note" type="textarea" :rows="2" placeholder="如：提供手语翻译、无障碍停车位等" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="interviewForm.note" type="textarea" :rows="2" placeholder="其他注意事项" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="interviewDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="sendInterviewInvite" :loading="interviewSending">发送邀约</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router'
import { conversationsApi } from '@/api/conversations'
import { applicationsApi } from '@/api/applications'
import { ElMessage } from 'element-plus'
import StatusBadge from '@/components/StatusBadge.vue'
import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'
import 'dayjs/locale/zh-cn'

dayjs.extend(relativeTime)
dayjs.locale('zh-cn')

const route = useRoute()
const router = useRouter()

const listLoading = ref(false)
const msgLoading = ref(false)
const sending = ref(false)
const interviewSending = ref(false)
const interviewDialogVisible = ref(false)

const conversations = ref<any[]>([])
const messages = ref<any[]>([])
const activeId = ref<string | null>(null)
const activeConv = ref<any>(null)
const inputText = ref('')
const searchKeyword = ref('')
const convSort = ref('latest')

const convListEl = ref<HTMLElement>()
const msgAreaEl = ref<HTMLElement>()
const msgBottomEl = ref<HTMLElement>()

const phraseGroups = reactive({
  inquiry: [
    '您好，您的简历我们已收到，我们对您的经历很感兴趣，方便进一步沟通吗？',
    '您好，我是 HR，看到您投递了我们的职位，请问您目前方便通话吗？',
  ],
  interview: [
    '想邀请您参加面试，请问您哪天方便？我们可以根据您的时间安排。',
    '您好，您的简历通过初步筛选，想邀请您参加下一轮面试，请问时间方便吗？',
  ],
  followup: [
    '感谢您参加面试！我们将在3个工作日内给您反馈，请耐心等待。',
    '很高兴和您见面，近期会给您回复，请保持联系！',
  ],
})

const interviewForm = reactive({
  type: 'ONSITE',
  scheduled_at: null as any,
  location: '',
  meeting_link: '',
  accessibility_note: '',
  note: '',
})

const disabilityTypes: Record<string, string> = { LIMB: '肢体', VISUAL: '视力', HEARING: '听力', SPEECH: '言语', INTELLECTUAL: '智力', MENTAL: '精神' }
const eduMap: Record<string, string> = { ANY: '不限', HIGH_SCHOOL: '高中', COLLEGE: '大专', BACHELOR: '本科', MASTER: '研究生' }
function disabilityLabel(t: string) { return disabilityTypes[t] || t }
function eduLabel(v: string) { return eduMap[v] || v || '--' }
function maskName(name: string) {
  if (!name) return '候选人'
  if (name.length === 1) return name
  return name[0] + '*'.repeat(name.length - 1)
}
function isHrMsg(msg: any) { return msg.sender_type === 'COMPANY' || msg.sender_role === 'HR' }

const totalUnread = computed(() => conversations.value.reduce((s, c) => s + (c.unread_count || 0), 0))

const filteredConvs = computed(() => {
  let list = [...conversations.value]
  if (searchKeyword.value) {
    const kw = searchKeyword.value.toLowerCase()
    list = list.filter(c =>
      (c.candidate_name || c.user?.name || '').toLowerCase().includes(kw) ||
      (c.job_title || c.job?.title || '').toLowerCase().includes(kw)
    )
  }
  if (convSort.value === 'unread') list.sort((a, b) => (b.unread_count || 0) - (a.unread_count || 0))
  return list
})

function formatTime(iso: string) {
  if (!iso) return ''
  const d = dayjs(iso)
  if (dayjs().diff(d, 'day') < 1) return d.format('HH:mm')
  if (dayjs().diff(d, 'day') < 7) return d.fromNow()
  return d.format('MM-DD')
}

function formatMsgTime(iso: string) {
  if (!iso) return ''
  return dayjs(iso).format('YYYY-MM-DD HH:mm')
}

function shouldShowTime(idx: number) {
  if (idx === 0) return true
  return dayjs(messages.value[idx].created_at).diff(dayjs(messages.value[idx-1].created_at), 'minute') > 10
}

function scrollToBottom() {
  msgBottomEl.value?.scrollIntoView({ behavior: 'smooth' })
}

async function loadConversations() {
  listLoading.value = true
  try {
    const data: any = await conversationsApi.list()
    conversations.value = Array.isArray(data) ? data : (data?.items || data?.list || [])
  } catch {
    conversations.value = []
  } finally {
    listLoading.value = false
  }
}

async function loadMessages(convId: string) {
  msgLoading.value = true
  messages.value = []
  try {
    const data: any = await conversationsApi.messages(convId, { page_size: 100 })
    const list: any[] = Array.isArray(data) ? data : (data?.items || data?.list || [])
    list.sort((a: any, b: any) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
    messages.value = list
    await nextTick()
    scrollToBottom()
    const conv = conversations.value.find(c => c.id === convId)
    if (conv) conv.unread_count = 0
  } catch {
    messages.value = []
  } finally {
    msgLoading.value = false
  }
}

function loadQuickPhrases() {
  // Quick phrases are statically defined; no API endpoint available
}

async function selectConv(conv: any) {
  activeId.value = conv.id
  activeConv.value = conv
  await loadMessages(conv.id)
  router.replace(`/messages/${conv.id}`)
}

async function sendMessage() {
  const text = inputText.value.trim()
  if (!text || !activeId.value) return
  if (text.length > 500) return
  sending.value = true
  const tempId = `temp_${Date.now()}`
  messages.value.push({ id: tempId, sender_type: 'COMPANY', sender_role: 'HR', content: text, created_at: new Date().toISOString(), type: 'TEXT' })
  inputText.value = ''
  await nextTick()
  scrollToBottom()
  try {
    const msg: any = await conversationsApi.send(activeId.value, text)
    const idx = messages.value.findIndex(m => m.id === tempId)
    if (idx !== -1 && msg) messages.value[idx] = msg
    const conv = conversations.value.find(c => c.id === activeId.value)
    if (conv) { conv.last_message = text; conv.last_message_time = new Date().toISOString() }
  } catch {
    messages.value = messages.value.filter(m => m.id !== tempId)
    inputText.value = text
  } finally {
    sending.value = false
  }
}

function usePhrase(content: string) { inputText.value = content }

function viewApplication() {
  if (activeConv.value?.application_id) router.push(`/applications?highlight=${activeConv.value.application_id}`)
  else router.push('/applications')
}

function openInterviewDialog() {
  Object.assign(interviewForm, { type: 'ONSITE', scheduled_at: null, location: '', meeting_link: '', accessibility_note: '', note: '' })
  interviewDialogVisible.value = true
}

async function sendInterviewInvite() {
  if (!interviewForm.scheduled_at) { ElMessage.warning('请选择面试时间'); return }
  interviewSending.value = true
  try {
    if (activeConv.value?.application_id) {
      await applicationsApi.scheduleInterview(activeConv.value.application_id, { ...interviewForm })
    }
    const timeStr = dayjs(interviewForm.scheduled_at).format('YYYY年MM月DD日 HH:mm')
    const typeStr = interviewForm.type === 'ONSITE' ? '现场面试' : interviewForm.type === 'VIDEO' ? '视频面试' : '电话面试'
    const lines = [`【面试邀请】${typeStr}`, `时间：${timeStr}`]
    if (interviewForm.type === 'ONSITE' && interviewForm.location) lines.push(`地点：${interviewForm.location}`)
    if (interviewForm.type === 'VIDEO' && interviewForm.meeting_link) lines.push(`会议链接：${interviewForm.meeting_link}`)
    if (interviewForm.accessibility_note) lines.push(`无障碍安排：${interviewForm.accessibility_note}`)
    if (interviewForm.note) lines.push(interviewForm.note)
    const inviteText = lines.join('\n')
    await conversationsApi.send(activeId.value!, inviteText, 'INTERVIEW_INVITE')
    messages.value.push({ id: `msg_${Date.now()}`, content: inviteText, type: 'INTERVIEW_INVITE', sender_type: 'COMPANY', sender_role: 'HR', created_at: new Date().toISOString() })
    await nextTick(); scrollToBottom()
    ElMessage.success('面试邀约已发送')
    interviewDialogVisible.value = false
  } finally {
    interviewSending.value = false
  }
}

let pollTimer: ReturnType<typeof setInterval>
onMounted(async () => {
  await loadConversations()
  await loadQuickPhrases()
  const id = route.params.id as string
  if (id) {
    const conv = conversations.value.find(c => c.id === id)
    if (conv) await selectConv(conv)
    else { activeId.value = id; activeConv.value = { id, candidate_name: '候选人', job_title: '' }; await loadMessages(id) }
  }
  pollTimer = setInterval(async () => {
    if (activeId.value && !msgLoading.value && !sending.value) {
      try {
        const data: any = await conversationsApi.messages(activeId.value, { page_size: 100 })
        const fresh: any[] = (Array.isArray(data) ? data : (data?.items || data?.list || []))
        fresh.sort((a: any, b: any) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
        const existingIds = new Set(messages.value.map((m: any) => m.id))
        const newMsgs = fresh.filter((m: any) => !existingIds.has(m.id) && !String(m.id).startsWith('temp_'))
        if (newMsgs.length > 0) { messages.value.push(...newMsgs); await nextTick(); scrollToBottom() }
      } catch { /* ignore */ }
    }
    try {
      const data: any = await conversationsApi.list()
      const convs = Array.isArray(data) ? data : (data?.items || data?.list || [])
      convs.forEach((c: any) => {
        const ex = conversations.value.find(e => e.id === c.id)
        if (ex && c.id !== activeId.value) ex.unread_count = c.unread_count
        if (!ex) conversations.value.unshift(c)
      })
    } catch { /* ignore */ }
  }, 5000)
})

onUnmounted(() => clearInterval(pollTimer))

watch(() => route.params.id, async (newId) => {
  if (newId && newId !== activeId.value) {
    const found = conversations.value.find(c => c.id === newId)
    if (found) await selectConv(found)
  }
})
</script>

<style scoped>
.messages-layout { display: flex; height: calc(100vh - 56px); overflow: hidden; background: #f5f7fa; }
.conv-panel { width: 300px; flex-shrink: 0; background: #fff; border-right: 1px solid #e4e7ed; display: flex; flex-direction: column; overflow: hidden; }
.conv-header { padding: 16px; border-bottom: 1px solid #e4e7ed; display: flex; align-items: center; justify-content: space-between; }
.panel-title { font-size: 15px; font-weight: 600; color: #1a1a1a; }
.conv-search { padding: 10px 16px; border-bottom: 1px solid #f0f0f0; }
.conv-list { flex: 1; overflow-y: auto; }
.conv-item { display: flex; align-items: flex-start; gap: 10px; padding: 12px 16px; cursor: pointer; border-bottom: 1px solid #f5f5f5; position: relative; transition: background 0.15s; }
.conv-item:hover { background: #f5f7fa; }
.conv-item.active { background: #e8f4fd; border-left: 3px solid #409eff; }
.conv-item.unread { background: #fffbe6; }
.conv-avatar { width: 40px; height: 40px; border-radius: 50%; background: #1a6cf7; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 16px; font-weight: 600; flex-shrink: 0; }
.conv-info { flex: 1; min-width: 0; }
.conv-top { display: flex; justify-content: space-between; align-items: center; }
.conv-name { font-size: 14px; font-weight: 500; color: #1a1a1a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 120px; }
.conv-time { font-size: 11px; color: #bbb; flex-shrink: 0; }
.conv-sub { margin-top: 2px; }
.conv-job { font-size: 11px; color: #888; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: block; }
.conv-last { font-size: 12px; color: #aaa; margin-top: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.unread-badge { position: absolute; right: 12px; top: 12px; }
.conv-empty { padding: 40px 0; text-align: center; }
.chat-area { flex: 1; display: flex; flex-direction: column; overflow: hidden; }
.chat-empty { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; background: #fff; color: #888; }
.chat-header { background: #fff; padding: 12px 20px; border-bottom: 1px solid #e4e7ed; display: flex; align-items: center; justify-content: space-between; }
.chat-header-info { display: flex; align-items: center; gap: 12px; }
.chat-avatar { width: 40px; height: 40px; border-radius: 50%; background: #1a6cf7; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 16px; font-weight: 600; flex-shrink: 0; }
.chat-name { font-size: 15px; font-weight: 600; color: #1a1a1a; display: flex; align-items: center; gap: 8px; }
.chat-job-tag { font-size: 12px; color: #888; font-weight: 400; background: #f0f0f0; padding: 2px 8px; border-radius: 10px; }
.a11y-hint { font-size: 12px; color: #e6a23c; display: flex; align-items: center; gap: 4px; margin-top: 4px; }
.chat-body-wrap { flex: 1; display: flex; overflow: hidden; }
.msg-area { flex: 1; overflow-y: auto; padding: 16px 20px; background: #f5f7fa; display: flex; flex-direction: column; gap: 8px; }
.msg-empty { text-align: center; color: #bbb; font-size: 13px; padding: 40px 0; }
.msg-time-sep { text-align: center; font-size: 12px; color: #bbb; padding: 4px 0; }
.msg-row { display: flex; align-items: flex-end; gap: 8px; }
.msg-row.msg-right { flex-direction: row-reverse; }
.msg-avatar { width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 600; flex-shrink: 0; }
.msg-avatar.other { background: #e8e8e8; color: #555; }
.msg-avatar.self { background: #1a6cf7; color: #fff; }
.msg-bubble-wrap { display: flex; flex-direction: column; max-width: 65%; }
.msg-row.msg-right .msg-bubble-wrap { align-items: flex-end; }
.msg-bubble { padding: 10px 14px; border-radius: 12px; font-size: 14px; line-height: 1.6; word-break: break-word; white-space: pre-wrap; }
.bubble-left { background: #fff; color: #1a1a1a; border-bottom-left-radius: 4px; box-shadow: 0 1px 4px rgba(0,0,0,0.06); }
.bubble-right { background: #1a6cf7; color: #fff; border-bottom-right-radius: 4px; }
.cand-sidebar { width: 240px; flex-shrink: 0; border-left: 1px solid #e4e7ed; background: #fff; overflow-y: auto; }
.cs-section { padding: 16px; border-bottom: 1px solid #f0f0f0; }
.cs-title { font-size: 11px; font-weight: 600; color: #aaa; margin-bottom: 10px; text-transform: uppercase; letter-spacing: 0.5px; }
.cs-name { font-size: 16px; font-weight: 600; color: #1a1a1a; }
.cs-field { display: flex; flex-direction: column; margin-top: 8px; font-size: 13px; }
.cs-label { font-size: 11px; color: #bbb; margin-bottom: 2px; }
.cs-need { font-size: 13px; padding: 6px 8px; background: #f5f7fa; border-radius: 6px; margin-bottom: 4px; }
.cs-need.important { background: #fff8e1; color: #e65100; font-weight: 500; }
.cs-need.none { color: #bbb; font-style: italic; }
.input-zone { border-top: 1px solid #e4e7ed; background: #fff; }
.quick-bar { padding: 8px 16px; border-bottom: 1px solid #f0f0f0; display: flex; gap: 8px; }
.input-area { padding: 10px 16px; }
.input-actions { display: flex; justify-content: space-between; align-items: center; margin-top: 8px; }
.char-count { font-size: 12px; color: #bbb; }
:deep(.el-textarea__inner) { resize: none; }
</style>
