import { defineStore } from 'pinia'
import { authApi } from '../api/auth'

interface UserInfo {
  id: string
  name: string
  phone: string
  status: string
  avatar_url?: string
  disability_types?: string[]
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: '' as string,
    user: null as UserInfo | null,
    isInited: false,
  }),
  getters: {
    isLoggedIn: (state) => !!state.token,
    isActive: (state) => state.user?.status === 'ACTIVE',
    isPending: (state) => state.user?.status === 'PENDING',
  },
  actions: {
    init() {
      const token = uni.getStorageSync('token')
      const user = uni.getStorageSync('user')
      if (token) this.token = token
      if (user) this.user = typeof user === 'string' ? JSON.parse(user) : user
      this.isInited = true
    },
    async login(phone: string, password: string) {
      const res = await authApi.login({ phone, password })
      this.setAuth(res)
      return res
    },
    async register(phone: string, password: string, name?: string) {
      const res = await authApi.register({ phone, password, name })
      this.setAuth(res)
      return res
    },
    setAuth(res: any) {
      this.token = res.access_token
      this.user = res.user
      uni.setStorageSync('token', res.access_token)
      uni.setStorageSync('user', JSON.stringify(res.user))
    },
    updateUser(user: Partial<UserInfo>) {
      this.user = { ...this.user, ...user } as UserInfo
      uni.setStorageSync('user', JSON.stringify(this.user))
    },
    logout() {
      this.token = ''
      this.user = null
      uni.removeStorageSync('token')
      uni.removeStorageSync('user')
      uni.reLaunch({ url: '/pages/login/index' })
    },
  },
})
