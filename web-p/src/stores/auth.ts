import { defineStore } from 'pinia'
import http from '@/api/http'

interface AdminUser {
  id: string
  name: string
  role: string
  permissions: string[]
  is_super: boolean
}

interface AuthState {
  token: string | null
  adminUser: AdminUser | null
}

export const useAuthStore = defineStore('auth', {
  state: (): AuthState => ({
    token: localStorage.getItem('ep_admin_token'),
    adminUser: (() => {
      try {
        const stored = localStorage.getItem('ep_admin_user')
        return stored ? JSON.parse(stored) : null
      } catch {
        return null
      }
    })(),
  }),

  getters: {
    isLoggedIn: (state): boolean => !!state.token && !!state.adminUser,
    hasPermission:
      (state) =>
      (code: string): boolean => {
        if (!state.adminUser) return false
        if (state.adminUser.is_super) return true
        return state.adminUser.permissions.includes(code)
      },
  },

  actions: {
    async login(username: string, password: string) {
      const data: any = await http.post('/auth/login', { username, password })
      this.token = data.access_token
      this.adminUser = data.admin
      localStorage.setItem('ep_admin_token', data.access_token)
      localStorage.setItem('ep_admin_user', JSON.stringify(data.admin))
    },

    async loadUser() {
      try {
        const data: any = await http.get('/auth/me')
        this.adminUser = data
        localStorage.setItem('ep_admin_user', JSON.stringify(data))
      } catch {
        this.logout()
      }
    },

    logout() {
      this.token = null
      this.adminUser = null
      localStorage.removeItem('ep_admin_token')
      localStorage.removeItem('ep_admin_user')
    },
  },
})
