const BASE_URL = 'https://fansclub.happyelements.com/ep/api/c'

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  data?: Record<string, any>
  params?: Record<string, any>
  auth?: boolean
}

function buildUrl(path: string, params?: Record<string, any>): string {
  const url = BASE_URL + path
  if (!params) return url
  const qs = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join('&')
  return qs ? `${url}?${qs}` : url
}

export function request<T = any>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', data, params, auth = true } = options
  const token = uni.getStorageSync('token')
  const header: Record<string, string> = {
    'Content-Type': 'application/json',
  }
  if (auth && token) {
    header['Authorization'] = `Bearer ${token}`
  }

  return new Promise((resolve, reject) => {
    uni.request({
      url: buildUrl(path, params),
      method,
      data,
      header,
      success: (res: any) => {
        if (res.statusCode === 401) {
          const existingToken = uni.getStorageSync('token')
          const body = res.data as any
          const msg = body?.detail || body?.message || '认证失败'
          if (existingToken) {
            uni.removeStorageSync('token')
            uni.reLaunch({ url: '/pages/login/index' })
            reject(new Error('登录已过期'))
          } else {
            reject(new Error(msg))
          }
          return
        }
        const body = res.data as { success: boolean; data: T; message?: string; detail?: string }
        if (body.success) {
          resolve(body.data)
        } else {
          const msg = body.message || (typeof body.detail === 'string' ? body.detail : '') || '请求失败'
          uni.showToast({ title: msg, icon: 'none' })
          reject(new Error(msg))
        }
      },
      fail: (err: any) => {
        uni.showToast({ title: '网络错误，请重试', icon: 'none' })
        reject(err)
      },
    })
  })
}
