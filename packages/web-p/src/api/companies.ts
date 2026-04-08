import client from './client'

export interface Company {
  id: number
  name: string
  creditCode: string
  legalPerson: string
  contactPhone: string
  contactEmail?: string
  province: string
  city: string
  industry: string
  scale: string
  logoUrl?: string
  licenseUrl?: string
  auditStatus: 'pending' | 'approved' | 'rejected' | 'suspended'
  auditNote?: string
  auditedAt?: string
  auditedBy?: string
  integrityScore: number
  integrityLevel: 'A' | 'B' | 'C' | 'D'
  activeJobCount: number
  totalHiredCount: number
  createdAt: string
}

export interface CompanyListParams {
  page?: number
  pageSize?: number
  keyword?: string
  auditStatus?: string
  province?: string
  industry?: string
}

export interface IntegrityAdjustment {
  delta: number
  reason: string
}

export const companiesApi = {
  list: (params: CompanyListParams) =>
    client.get<{ list: Company[]; total: number }>('/admin/companies', { params }).then((r) => r.data),

  getById: (id: number) =>
    client.get<Company>(`/admin/companies/${id}`).then((r) => r.data),

  audit: (id: number, data: { action: 'approve' | 'reject' | 'suspend'; note?: string }) =>
    client.post(`/admin/companies/${id}/audit`, data).then((r) => r.data),

  adjustIntegrity: (id: number, data: IntegrityAdjustment) =>
    client.post(`/admin/companies/${id}/integrity`, data).then((r) => r.data),

  getIntegrityHistory: (id: number) =>
    client.get<{ list: any[]; total: number }>(`/admin/companies/${id}/integrity/history`).then((r) => r.data),
}
