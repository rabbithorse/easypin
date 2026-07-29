import axios from 'axios'
import { ElMessage } from 'element-plus'

const http = axios.create({
  baseURL: `${import.meta.env.BASE_URL}api/b`,
  timeout: 15000,
})

http.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

http.interceptors.response.use(
  (response) => {
    const res = response.data
    if (res && typeof res === 'object' && 'success' in res) {
      if (res.success) {
        return res.data
      } else {
        ElMessage.error(res.message || '操作失败')
        return Promise.reject(new Error(res.message || '操作失败'))
      }
    }
    return res
  },
  (error) => {
    const isLoginRequest = error.config?.url?.includes('/auth/login')
    if (error.response?.status === 401 && !isLoginRequest) {
      localStorage.removeItem('token')
      localStorage.removeItem('companyUser')
      window.location.href = `${import.meta.env.BASE_URL}login`
      return Promise.reject(error)
    }
    const data = error.response?.data
    const message =
      data?.message || (typeof data?.detail === 'string' ? data.detail : null) || error.message || '网络错误，请稍后重试'
    ElMessage.error(message)
    return Promise.reject(new Error(message))
  }
)

export default http
