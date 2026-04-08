import client from './client'

export interface CUser {
  id: number
  phone: string
  nickname: string
  realName?: string
  avatar?: string
  disabilityType?: string
  disabilityCertNo?: string
  disabilityCertStatus: 'none' | 'pending' | 'approved' | 'rejected'
  disabilityCertFrontUrl?: string
  disabilityCertBackUrl?: string
  reviewNote?: string
  reviewedAt?: string
  reviewedBy?: string
  status: 'active' | 'banned'
  createdAt: string
  lastLoginAt?: string
}

export interface UserListParams {
  page?: number
  pageSize?: number
  keyword?: string
  disabilityCertStatus?: string
  status?: string
  startDate?: string
  endDate?: string
}

export const usersApi = {
  list: (params: UserListParams) =>
    client.get<{ list: CUser[]; total: number }>('/admin/users', { params }).then((r) => r.data),

  getById: (id: number) =>
    client.get<CUser>(`/admin/users/${id}`).then((r) => r.data),

  reviewCert: (id: number, data: { action: 'approve' | 'reject'; note?: string }) =>
    client.post(`/admin/users/${id}/cert-review`, data).then((r) => r.data),

  ban: (id: number, reason: string) =>
    client.post(`/admin/users/${id}/ban`, { reason }).then((r) => r.data),

  unban: (id: number) =>
    client.post(`/admin/users/${id}/unban`).then((r) => r.data),

  exportCSV: (params: UserListParams) =>
    client.get('/admin/users/export', { params, responseType: 'blob' }).then((r) => r.data),
}
