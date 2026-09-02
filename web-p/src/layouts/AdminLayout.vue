<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
const baseUrl = import.meta.env.BASE_URL
import { useAuthStore } from '@/stores/auth'
import { ElMessageBox } from 'element-plus'
import { SwitchButton, Expand, Fold, ArrowDown } from '@element-plus/icons-vue'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const isCollapsed = ref(false)
const activeMenu = computed(() => route.path)

const breadcrumbs = computed(() => {
  const crumbs = [{ title: '首页', path: '/dashboard' }]
  if (route.meta?.title && route.path !== '/dashboard') {
    crumbs.push({ title: route.meta.title as string, path: route.path })
  }
  return crumbs
})

const menuItems = [
  {
    title: '数据概览',
    icon: 'DataAnalysis',
    children: [
      { title: '数据总览', path: '/dashboard', icon: 'PieChart' },
      { title: '预警中心', path: '/dashboard/alerts', icon: 'Warning' },
    ],
  },
  {
    title: '平台管理',
    icon: 'Management',
    children: [
      { title: '用户管理', path: '/users', icon: 'User' },
      { title: '企业管理', path: '/companies', icon: 'OfficeBuilding' },
      { title: '岗位审核', path: '/jobs/audit', icon: 'DocumentChecked' },
      { title: '客服工单', path: '/tickets', icon: 'Service' },
    ],
  },
  {
    title: '内容管理',
    icon: 'Document',
    children: [
      { title: '政策/课程', path: '/content/policies', icon: 'Reading' },
      { title: '常见问题', path: '/content/faqs', icon: 'QuestionFilled' },
      { title: '推荐策略', path: '/content/strategies', icon: 'MagicStick' },
    ],
  },
  {
    title: '运营工具',
    icon: 'Tools',
    children: [
      { title: '残保金参数', path: '/ops/fund-params', icon: 'Money' },
      { title: '消息推送', path: '/ops/push', icon: 'BellFilled' },
      { title: '录用管理', path: '/ops/contracts', icon: 'Stamp' },
    ],
  },
  {
    title: '系统设置',
    icon: 'Setting',
    children: [
      { title: '角色权限', path: '/system/rbac', icon: 'Lock' },
      { title: '数据字典', path: '/system/dicts', icon: 'Collection' },
      { title: '操作日志', path: '/system/audit-logs', icon: 'Clock' },
    ],
  },
]

function toggleCollapse() {
  isCollapsed.value = !isCollapsed.value
}

async function handleLogout() {
  try {
    await ElMessageBox.confirm('确认退出登录？', '提示', {
      confirmButtonText: '确认',
      cancelButtonText: '取消',
      type: 'warning',
    })
    authStore.logout()
    router.push('/login')
  } catch {}
}
</script>

<template>
  <el-container class="admin-layout">
    <!-- Sidebar -->
    <el-aside :width="isCollapsed ? '64px' : '240px'" class="admin-aside">
      <div class="logo-area" :class="{ collapsed: isCollapsed }">
        <img :src="`${baseUrl}icon.png`" class="logo-icon" alt="EasyPin" />
        <span v-if="!isCollapsed" class="logo-text">EasyPin 管理后台</span>
      </div>

      <el-menu
        :default-active="activeMenu"
        :collapse="isCollapsed"
        :collapse-transition="false"
        background-color="#001529"
        text-color="#ffffffa6"
        active-text-color="#ffffff"
        router
        class="admin-menu"
      >
        <el-sub-menu
          v-for="group in menuItems"
          :key="group.title"
          :index="group.title"
        >
          <template #title>
            <el-icon><component :is="group.icon" /></el-icon>
            <span>{{ group.title }}</span>
          </template>
          <el-menu-item
            v-for="item in group.children"
            :key="item.path"
            :index="item.path"
          >
            <el-icon><component :is="item.icon" /></el-icon>
            <template #title>{{ item.title }}</template>
          </el-menu-item>
        </el-sub-menu>
      </el-menu>
    </el-aside>

    <el-container class="main-container">
      <!-- Header -->
      <el-header class="admin-header">
        <div class="header-left">
          <el-button
            :icon="isCollapsed ? Expand : Fold"
            text
            size="large"
            @click="toggleCollapse"
            class="collapse-btn"
          />
          <el-breadcrumb separator="/">
            <el-breadcrumb-item
              v-for="crumb in breadcrumbs"
              :key="crumb.path"
              :to="crumb.path !== route.path ? { path: crumb.path } : undefined"
            >
              {{ crumb.title }}
            </el-breadcrumb-item>
          </el-breadcrumb>
        </div>

        <div class="header-right">
          <el-dropdown @command="handleLogout">
            <div class="admin-user">
              <el-avatar :size="32" style="background: #409eff; margin-right: 8px">
                {{ authStore.adminUser?.name?.charAt(0) ?? 'A' }}
              </el-avatar>
              <span class="admin-name">{{ authStore.adminUser?.name ?? '管理员' }}</span>
              <el-icon style="margin-left: 4px"><ArrowDown /></el-icon>
            </div>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="logout" :icon="SwitchButton">退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>

      <!-- Main Content -->
      <el-main class="admin-main">
        <router-view v-slot="{ Component, route: currentRoute }">
          <keep-alive :include="['UserListView', 'CompanyListView', 'JobAuditView', 'TicketListView']">
            <component :is="Component" :key="currentRoute.path" />
          </keep-alive>
        </router-view>
      </el-main>
    </el-container>
  </el-container>
</template>


<style scoped>
.admin-layout {
  height: 100vh;
  overflow: hidden;
}

.admin-aside {
  background-color: #001529;
  transition: width 0.3s;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.logo-area {
  height: 64px;
  display: flex;
  align-items: center;
  padding: 0 20px;
  background-color: #002140;
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
}

.logo-area.collapsed {
  padding: 0;
  justify-content: center;
}

.logo-icon {
  width: 32px;
  height: 32px;
  flex-shrink: 0;
  object-fit: contain;
}

.logo-text {
  color: white;
  font-size: 15px;
  font-weight: 600;
  margin-left: 12px;
}

.admin-menu {
  border-right: none;
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
}

.main-container {
  flex: 1;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.admin-header {
  height: 64px;
  background: #fff;
  border-bottom: 1px solid #e8e8e8;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
}

.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.collapse-btn {
  font-size: 20px;
  color: #595959;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 16px;
}

.admin-user {
  display: flex;
  align-items: center;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 6px;
  transition: background 0.2s;
}

.admin-user:hover {
  background: #f5f5f5;
}

.admin-name {
  font-size: 14px;
  color: #333;
}

.admin-main {
  flex: 1;
  overflow-y: auto;
  background: #f0f2f5;
  padding: 0;
}
</style>
