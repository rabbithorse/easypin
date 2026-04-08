import http from './http'

export const getJobs = (params?: any) => http.get('/jobs', { params })
export const getJob = (id: string) => http.get(`/jobs/${id}`)
export const auditJob = (id: string, action: 'approve' | 'reject' | 'flag', note?: string) =>
  http.patch(`/jobs/${id}/audit`, { action, note })

export const getSensitiveWords = (params?: any) => http.get('/jobs/sensitive-words', { params })
export const createSensitiveWord = (word: string, category?: string) =>
  http.post('/jobs/sensitive-words', { word, category })
export const deleteSensitiveWord = (id: string) => http.delete(`/jobs/sensitive-words/${id}`)
