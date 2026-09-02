import http from './http'

export const getJobs = (params?: any) => http.get('/jobs', { params })
export const getJob = (id: string) => http.get(`/jobs/${id}`)
export const auditJob = (id: string, action: 'approve' | 'reject' | 'flag', note?: string) =>
  http.patch(`/jobs/${id}/audit`, { action, note })

export const getSensitiveWords = (params?: any) => {
  // 后端不支持 keyword 参数，移除避免 422
  const { keyword, ...rest } = params || {}
  return http.get('/jobs/sensitive-words', { params: rest })
}
export const createSensitiveWord = (word: string, category?: string) =>
  http.post('/jobs/sensitive-words', { word, category })
export const deleteSensitiveWord = (id: string) => http.delete(`/jobs/sensitive-words/${id}`)
