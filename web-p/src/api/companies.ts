import http from './http'

export const getCompanies = (params?: any) => http.get('/companies', { params })
export const getCompany = (id: string) => http.get(`/companies/${id}`)
export const updateCompanyStatus = (id: string, status: string, reason?: string) =>
  http.patch(`/companies/${id}/status`, { status, reason })
export const adjustTrustScore = (id: string, delta: number, reason: string) =>
  http.patch(`/companies/${id}/trust-score`, { delta, reason })
export const getInspections = (companyId: string) =>
  http.get(`/companies/${companyId}/inspections`)
export const createInspection = (companyId: string, data: any) =>
  http.post(`/companies/${companyId}/inspections`, data)
