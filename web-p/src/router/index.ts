import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/login',
      name: 'Login',
      component: () => import('@/views/auth/LoginView.vue'),
      meta: { title: '登录', requiresAuth: false },
    },
    {
      path: '/',
      component: () => import('@/layouts/AdminLayout.vue'),
      meta: { requiresAuth: true },
      redirect: '/dashboard',
      children: [
        {
          path: 'dashboard',
          name: 'Dashboard',
          component: () => import('@/views/dashboard/OverviewView.vue'),
          meta: { title: '数据总览' },
        },
        {
          path: 'dashboard/alerts',
          name: 'Alerts',
          component: () => import('@/views/dashboard/AlertsView.vue'),
          meta: { title: '预警中心' },
        },
        {
          path: 'users',
          name: 'UserList',
          component: () => import('@/views/users/UserListView.vue'),
          meta: { title: '用户管理' },
        },
        {
          path: 'users/:id',
          name: 'UserDetail',
          component: () => import('@/views/users/UserDetailView.vue'),
          meta: { title: '用户详情' },
        },
        {
          path: 'companies',
          name: 'CompanyList',
          component: () => import('@/views/companies/CompanyListView.vue'),
          meta: { title: '企业管理' },
        },
        {
          path: 'companies/:id',
          name: 'CompanyDetail',
          component: () => import('@/views/companies/CompanyDetailView.vue'),
          meta: { title: '企业详情' },
        },
        {
          path: 'jobs/audit',
          name: 'JobAudit',
          component: () => import('@/views/jobs/JobAuditView.vue'),
          meta: { title: '岗位审核' },
        },
        {
          path: 'content/policies',
          name: 'PolicyList',
          component: () => import('@/views/content/PolicyListView.vue'),
          meta: { title: '政策/课程' },
        },
        {
          path: 'content/faqs',
          name: 'FaqList',
          component: () => import('@/views/content/FaqListView.vue'),
          meta: { title: '常见问题' },
        },
        {
          path: 'content/strategies',
          name: 'RecommendStrategy',
          component: () => import('@/views/content/RecommendStrategyView.vue'),
          meta: { title: '推荐策略' },
        },
        {
          path: 'ops/fund-params',
          name: 'FundParams',
          component: () => import('@/views/ops/FundParamsView.vue'),
          meta: { title: '残保金参数' },
        },
        {
          path: 'ops/push',
          name: 'MessagePush',
          component: () => import('@/views/ops/MessagePushView.vue'),
          meta: { title: '消息推送' },
        },
        {
          path: 'ops/contracts',
          name: 'Contracts',
          component: () => import('@/views/ops/ContractView.vue'),
          meta: { title: '录用管理' },
        },
        {
          path: 'tickets',
          name: 'TicketList',
          component: () => import('@/views/tickets/TicketListView.vue'),
          meta: { title: '客服工单' },
        },
        {
          path: 'system/rbac',
          name: 'Rbac',
          component: () => import('@/views/system/RbacView.vue'),
          meta: { title: '角色权限' },
        },
        {
          path: 'system/dicts',
          name: 'Dicts',
          component: () => import('@/views/system/DictView.vue'),
          meta: { title: '数据字典' },
        },
        {
          path: 'system/audit-logs',
          name: 'AuditLogs',
          component: () => import('@/views/system/AuditLogView.vue'),
          meta: { title: '操作日志' },
        },
      ],
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/dashboard',
    },
  ],
})

router.beforeEach((to, _from, next) => {
  const authStore = useAuthStore()
  if (to.meta.requiresAuth === false) {
    if (to.path === '/login' && authStore.isLoggedIn) {
      next('/dashboard')
    } else {
      next()
    }
  } else {
    if (!authStore.isLoggedIn) {
      next({ path: '/login', query: { redirect: to.fullPath } })
    } else {
      next()
    }
  }
})

export default router
