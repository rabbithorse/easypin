import http from './http'

export const jobsApi = {
  list: (params?: any) => http.get('/jobs', { params }),
  get: (id: string) => http.get(`/jobs/${id}`),
  create: (data: any) => http.post('/jobs', data),
  update: (id: string, data: any) => http.put(`/jobs/${id}`, data),
  close: (id: string) => http.delete(`/jobs/${id}`),
}
