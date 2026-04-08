import client from './client'

export interface FundParam {
  id: number
  province: string
  city: string
  year: number
  avgWage: number
  employRatio: number
  exemptCount: number
  updatedAt: string
  updatedBy: string
}

export interface MessageTask {
  id: number
  title: string
  content: string
  type: 'notification' | 'sms' | 'email' | 'in_app'
  audience: 'all' | 'c_users' | 'b_users' | 'custom'
  audienceFilter?: Record<string, any>
  scheduledAt?: string
  status: 'draft' | 'scheduled' | 'sending' | 'sent' | 'failed'
  totalCount: number
  sentCount: number
  failedCount: number
  createdAt: string
  createdBy: string
}

export const opsApi = {
  // Fund params
  listFundParams: (params?: { province?: string; city?: string; year?: number }) =>
    client.get<{ list: FundParam[]; total: number }>('/admin/ops/fund-params', { params }).then((r) => r.data),
  upsertFundParam: (data: Partial<FundParam>) =>
    client.post<FundParam>('/admin/ops/fund-params', data).then((r) => r.data),
  deleteFundParam: (id: number) =>
    client.delete(`/admin/ops/fund-params/${id}`).then((r) => r.data),
  importFundParams: (formData: FormData) =>
    client.post('/admin/ops/fund-params/import', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data),

  // Message push
  listMessages: (params?: any) =>
    client.get<{ list: MessageTask[]; total: number }>('/admin/ops/messages', { params }).then((r) => r.data),
  createMessage: (data: Partial<MessageTask>) =>
    client.post<MessageTask>('/admin/ops/messages', data).then((r) => r.data),
  sendMessage: (id: number) =>
    client.post(`/admin/ops/messages/${id}/send`).then((r) => r.data),
  cancelMessage: (id: number) =>
    client.post(`/admin/ops/messages/${id}/cancel`).then((r) => r.data),
  getMessageDetail: (id: number) =>
    client.get<MessageTask>(`/admin/ops/messages/${id}`).then((r) => r.data),
}
