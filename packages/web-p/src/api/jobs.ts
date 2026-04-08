import client from './client'

export interface Job {
  id: number
  companyId: number
  companyName: string
  title: string
  category: string
  city: string
  salaryMin: number
  salaryMax: number
  disabilityTypes: string[]
  description: string
  requirements: string
  auditStatus: 'pending' | 'approved' | 'rejected' | 'offline'
  auditNote?: string
  auditedAt?: string
  auditedBy?: string
  createdAt: string
}

export interface JobListParams {
  page?: number
  pageSize?: number
  keyword?: string
  auditStatus?: string
  companyId?: number
  city?: string
}

export const jobsApi = {
  auditList: (params: JobListParams) =>
    client.get<{ list: Job[]; total: number }>('/admin/jobs/audit', { params }).then((r) => r.data),

  getById: (id: number) =>
    client.get<Job>(`/admin/jobs/${id}`).then((r) => r.data),

  audit: (id: number, data: { action: 'approve' | 'reject'; note?: string }) =>
    client.post(`/admin/jobs/${id}/audit`, data).then((r) => r.data),

  batchAudit: (data: { ids: number[]; action: 'approve' | 'reject'; note?: string }) =>
    client.post('/admin/jobs/batch-audit', data).then((r) => r.data),
}
