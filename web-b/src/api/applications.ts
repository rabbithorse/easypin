import http from './http'

export const applicationsApi = {
  list: (params?: any) => http.get('/applications', { params }),
  get: (id: string) => http.get(`/applications/${id}`),
  updateStatus: (id: string, status: string) =>
    http.patch(`/applications/${id}/status`, { status }),
  setLabel: (id: string, label: string) =>
    http.patch(`/applications/${id}/label`, { label }),
  scheduleInterview: (appId: string, data: any) =>
    http.post(`/applications/${appId}/interview`, data),
}
