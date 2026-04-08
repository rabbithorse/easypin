<template>
  <el-container style="height: 100vh; overflow: hidden;">
    <!-- Sidebar -->
    <el-aside :width="sidebarWidth" class="sidebar">
      <div class="sidebar-logo">
        <img src="/icon.png" class="logo-icon" alt="EasyPin" />
        <div v-if="!collapsed">
          <div class="logo-name">EasyPin</div>
          <div class="logo-sub">企业版</div>
        </div>
      </div>

      <div class="company-info" v-if="!collapsed">
        <div class="company-name">{{ authStore.companyName }}</div>
        <StatusBadge :status="authStore.companyStatus" size="small" />
      </div>

      <el-menu
        :default-active="activeMenu"
        :collapse="collapsed"
        router
        background-color="#1a2235"
        text-color="rgba(255,255,255,0.7)"
        active-text-color="#ffffff"
        class="sidebar-menu"
      >
        <el-menu-item index="/workbench">
          <el-icon><HomeFilled /></el-icon>
          <template #title>工作台</template>
        </el-menu-item>
        <el-menu-item index="/company">
          <el-icon><OfficeBuilding /></el-icon>
          <template #title>企业信息</template>
        </el-menu-item>
        <el-menu-item index="/jobs">
          <el-icon><Briefcase /></el-icon>
          <template #title>岗位管理</template>
        </el-menu-item>
        <el-menu-item index="/applications">
          <el-icon><Document /></el-icon>
          <template #title>简历管理</template>
        </el-menu-item>
        <el-menu-item index="/messages">
          <el-icon>
            <el-badge :value="unreadCount > 0 ? unreadCount : ''" :max="99" class="menu-badge">
              <ChatDotRound />
            </el-badge>
          </el-icon>
          <template #title>
            消息中心
            <el-badge v-if="unreadCount > 0 && !collapsed" :value="unreadCount" :max="99" class="title-badge" />
          </template>
        </el-menu-item>
      </el-menu>

      <div class="sidebar-collapse" @click="collapsed = !collapsed">
        <el-icon>
          <ArrowLeft v-if="!collapsed" />
          <ArrowRight v-else />
        </el-icon>
      </div>
    </el-aside>

    <el-container style="flex-direction: column; overflow: hidden;">
      <!-- Header -->
      <el-header class="header" height="56px">
        <div class="header-left">
          <el-breadcrumb separator="/">
            <el-breadcrumb-item :to="{ path: '/' }">首页</el-breadcrumb-item>
            <el-breadcrumb-item v-for="item in breadcrumbs" :key="item.path">
              {{ item.label }}
            </el-breadcrumb-item>
          </el-breadcrumb>
        </div>
        <div class="header-right">
          <el-dropdown @command="handleCommand">
            <div class="user-info">
              <el-avatar :size="32" style="background: #1a6cf7;">
                {{ userInitial }}
              </el-avatar>
              <span class="user-name">{{ authStore.companyUser?.name || '管理员' }}</span>
              <el-icon><ArrowDown /></el-icon>
            </div>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="profile">
                  <el-icon><User /></el-icon>企业信息
                </el-dropdown-item>
                <el-dropdown-item command="logout" divided>
                  <el-icon><SwitchButton /></el-icon>退出登录
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>

      <!-- Pending warning bar -->
      <div v-if="authStore.companyStatus === 'PENDING'" class="pending-bar">
        <el-icon><WarningFilled /></el-icon>
        企业账号正在审核中，部分功能暂时受限。审核通过后即可完整使用所有功能。
        <router-link to="/company" class="pending-link">查看详情</router-link>
      </div>

      <!-- Main content -->
      <el-main class="main-content">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup lang="ts">
import { useAuthStore } from '@/stores/auth'
import { conversationsApi } from '@/api/conversations'
import StatusBadge from '@/components/StatusBadge.vue'
import { useRouter, useRoute } from 'vue-router'

const authStore = useAuthStore()
const router = useRouter()
const route = useRoute()

const collapsed = ref(false)
const unreadCount = ref(0)
const sidebarWidth = computed(() => collapsed.value ? '64px' : '220px')

const routeLabelMap: Record<string, string> = {
  '/workbench': '工作台',
  '/company': '企业信息',
  '/jobs': '岗位管理',
  '/jobs/create': '发布职位',
  '/applications': '简历管理',
  '/messages': '消息中心',
}

const activeMenu = computed(() => {
  const path = route.path
  if (path.startsWith('/jobs/') && path.endsWith('/edit')) return '/jobs'
  if (path.startsWith('/messages/')) return '/messages'
  return path
})

const breadcrumbs = computed(() => {
  const path = route.path
  if (path.startsWith('/jobs/') && path.endsWith('/edit')) {
    return [{ path: '/jobs', label: '岗位管理' }, { path, label: '编辑职位' }]
  }
  if (path === '/jobs/create') {
    return [{ path: '/jobs', label: '岗位管理' }, { path, label: '发布职位' }]
  }
  const label = routeLabelMap[path]
  return label ? [{ path, label }] : []
})

const userInitial = computed(() => {
  const name = authStore.companyUser?.name || '管'
  return name.charAt(0)
})

async function loadUnreadCount() {
  try {
    const convs: any[] = await conversationsApi.list() as any
    if (Array.isArray(convs)) {
      unreadCount.value = convs.reduce((sum, c) => sum + (c.unread_count || 0), 0)
    }
  } catch {
    // ignore
  }
}

function handleCommand(cmd: string) {
  if (cmd === 'profile') {
    router.push('/company')
  } else if (cmd === 'logout') {
    authStore.logout()
    router.push('/login')
  }
}

onMounted(() => {
  loadUnreadCount()
  authStore.loadProfile()
})

// Poll unread count every 30s
let pollTimer: ReturnType<typeof setInterval>
onMounted(() => { pollTimer = setInterval(loadUnreadCount, 30000) })
onUnmounted(() => clearInterval(pollTimer))
</script>

<style scoped>
.sidebar {
  background: #1a2235;
  display: flex;
  flex-direction: column;
  transition: width 0.25s;
  overflow: hidden;
}
.sidebar-logo {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 20px 16px;
  border-bottom: 1px solid rgba(255,255,255,0.08);
}
.logo-icon { width: 32px; height: 32px; flex-shrink: 0; object-fit: contain; }
.logo-name { font-size: 18px; font-weight: 700; color: #fff; }
.logo-sub { font-size: 11px; color: rgba(255,255,255,0.5); }
.company-info {
  padding: 12px 16px;
  border-bottom: 1px solid rgba(255,255,255,0.08);
}
.company-name {
  font-size: 13px;
  color: rgba(255,255,255,0.85);
  font-weight: 500;
  margin-bottom: 6px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.sidebar-menu {
  flex: 1;
  border-right: none;
  overflow-y: auto;
}
:deep(.el-menu-item) {
  height: 50px;
  line-height: 50px;
}
:deep(.el-menu-item.is-active) {
  background: rgba(64, 158, 255, 0.2) !important;
  border-right: 3px solid #409eff;
}
:deep(.el-menu-item:hover) {
  background: rgba(255,255,255,0.08) !important;
}
.menu-badge :deep(.el-badge__content) { font-size: 10px; }
.title-badge { margin-left: 8px; }
.sidebar-collapse {
  padding: 16px;
  display: flex;
  justify-content: center;
  color: rgba(255,255,255,0.5);
  cursor: pointer;
  border-top: 1px solid rgba(255,255,255,0.08);
}
.sidebar-collapse:hover { color: #fff; }
.header {
  background: #fff;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  border-bottom: 1px solid #e4e7ed;
  box-shadow: 0 1px 4px rgba(0,0,0,0.06);
}
.header-left { flex: 1; }
.header-right { display: flex; align-items: center; gap: 16px; }
.user-info { display: flex; align-items: center; gap: 8px; cursor: pointer; }
.user-name { font-size: 14px; color: #333; }
.pending-bar {
  background: #fff8e1;
  border-bottom: 1px solid #ffe082;
  padding: 8px 24px;
  font-size: 13px;
  color: #e65100;
  display: flex;
  align-items: center;
  gap: 8px;
}
.pending-link { color: #1a6cf7; margin-left: 8px; text-decoration: none; font-weight: 500; }
.pending-link:hover { text-decoration: underline; }
.main-content {
  overflow-y: auto;
  background: #f5f7fa;
  padding: 0;
}
</style>
