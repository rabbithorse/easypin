import { request } from './http'

export const applicationsApi = {
  apply: (jobId: string) => request('/applications', { method: 'POST', data: { job_id: jobId } }),
  list: (params?: any) => request('/applications', { params }),
  detail: (id: string) => request(`/applications/${id}`),
  withdraw: (id: string) => request(`/applications/${id}`, { method: 'DELETE' }),
}
