import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/login',
      component: () => import('@/layouts/AuthLayout.vue'),
      children: [
        { path: '', name: 'Login', component: () => import('@/views/auth/LoginView.vue') },
      ],
      meta: { guest: true },
    },
    {
      path: '/register',
      component: () => import('@/layouts/AuthLayout.vue'),
      children: [
        { path: '', name: 'Register', component: () => import('@/views/auth/RegisterView.vue') },
      ],
      meta: { guest: true },
    },
    {
      path: '/',
      component: () => import('@/layouts/CompanyLayout.vue'),
      meta: { requiresAuth: true },
      children: [
        { path: '', redirect: '/workbench' },
        {
          path: 'workbench',
          name: 'Workbench',
          component: () => import('@/views/workbench/WorkbenchView.vue'),
        },
        {
          path: 'company',
          name: 'CompanyProfile',
          component: () => import('@/views/company/CompanyProfileView.vue'),
        },
        {
          path: 'jobs',
          name: 'JobList',
          component: () => import('@/views/jobs/JobListView.vue'),
        },
        {
          path: 'jobs/create',
          name: 'JobCreate',
          component: () => import('@/views/jobs/JobEditView.vue'),
        },
        {
          path: 'jobs/:id/edit',
          name: 'JobEdit',
          component: () => import('@/views/jobs/JobEditView.vue'),
        },
        {
          path: 'applications',
          name: 'Applications',
          component: () => import('@/views/applications/ApplicationListView.vue'),
        },
        {
          path: 'messages',
          name: 'Messages',
          component: () => import('@/views/messages/MessagesView.vue'),
        },
        {
          path: 'messages/:id',
          name: 'Chat',
          component: () => import('@/views/messages/MessagesView.vue'),
        },
      ],
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

router.beforeEach((to, _from, next) => {
  const token = localStorage.getItem('token')
  if (to.meta.requiresAuth && !token) {
    next('/login')
  } else if (to.meta.guest && token) {
    next('/workbench')
  } else {
    next()
  }
})

export default router
