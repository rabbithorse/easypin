import { defineStore } from 'pinia'
import { authApi } from '@/api/auth'

interface CompanyUser {
  id: string
  name: string
  phone: string
  company_id: string
  role: string
}

interface Company {
  id: string
  name: string
  status: string
  trust_score: number
}

interface AuthState {
  token: string | null
  companyUser: CompanyUser | null
  company: Company | null
}

export const useAuthStore = defineStore('auth', {
  state: (): AuthState => ({
    token: localStorage.getItem('token'),
    companyUser: (() => {
      try {
        const s = localStorage.getItem('companyUser')
        return s ? JSON.parse(s) : null
      } catch {
        return null
      }
    })(),
    company: (() => {
      try {
        const s = localStorage.getItem('company')
        return s ? JSON.parse(s) : null
      } catch {
        return null
      }
    })(),
  }),

  getters: {
    isLoggedIn: (state) => !!state.token,
    companyName: (state) => state.company?.name || state.companyUser?.name || '未知企业',
    isOwner: (state) => state.companyUser?.role === 'OWNER',
    companyStatus: (state) => state.company?.status || 'PENDING',
  },

  actions: {
    async login(phone: string, password: string) {
      const res: any = await authApi.login({ phone, password })
      const token = res.access_token || res.token
      this.token = token
      this.companyUser = res.user
      this.company = res.company
      localStorage.setItem('token', token)
      localStorage.setItem('companyUser', JSON.stringify(res.user))
      localStorage.setItem('company', JSON.stringify(res.company))
    },

    logout() {
      this.token = null
      this.companyUser = null
      this.company = null
      localStorage.removeItem('token')
      localStorage.removeItem('companyUser')
      localStorage.removeItem('company')
    },

    async loadProfile() {
      try {
        const res: any = await authApi.me()
        if (res.user) {
          this.companyUser = res.user
          localStorage.setItem('companyUser', JSON.stringify(res.user))
        }
        if (res.company) {
          this.company = res.company
          localStorage.setItem('company', JSON.stringify(res.company))
        }
      } catch {
        // Use stored data if API fails
      }
    },

    updateCompany(company: Company) {
      this.company = company
      localStorage.setItem('company', JSON.stringify(company))
    },
  },
})
