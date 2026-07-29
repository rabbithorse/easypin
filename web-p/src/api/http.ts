import axios from 'axios'
import { ElMessage } from 'element-plus'

const http = axios.create({
  baseURL: `${import.meta.env.BASE_URL}api/p`,
  timeout: 15000,
})

http.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('ep_admin_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

http.interceptors.response.use(
  (response) => {
    const res = response.data
    if (res && typeof res === 'object' && 'success' in res) {
      if (res.success) {
        return res.data
      } else {
        const msg = res.message || '请求失败'
        ElMessage.error(msg)
        return Promise.reject(new Error(msg))
      }
    }
    return response.data
  },
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('ep_admin_token')
      localStorage.removeItem('ep_admin_user')
      window.location.href = `${import.meta.env.BASE_URL}login`
      return Promise.reject(error)
    }
    const data = error.response?.data
    const msg = data?.message || (typeof data?.detail === 'string' ? data.detail : null) || error.message || '网络错误'
    ElMessage.error(msg)
    return Promise.reject(error)
  }
)

export default http
