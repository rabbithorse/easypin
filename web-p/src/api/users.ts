import http from './http'

export const getUsers = (params?: any) => http.get('/users', { params })
export const getUser = (id: string) => http.get(`/users/${id}`)
export const updateUserStatus = (id: string, status: string, reason?: string) =>
  http.patch(`/users/${id}/status`, { status, reason })
export const reviewCert = (id: string, approved: boolean, reject_reason?: string) =>
  http.patch(`/users/${id}/cert-review`, { approved, reject_reason })
export const updateEmploymentStatus = (id: string, status: string) =>
  http.patch(`/users/${id}/employment`, { employment_status: status })
