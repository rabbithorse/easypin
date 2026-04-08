import http from './http'

export const conversationsApi = {
  list: () => http.get('/conversations'),
  messages: (id: string, params?: any) =>
    http.get(`/conversations/${id}/messages`, { params }),
  send: (id: string, content: string, type = 'TEXT') =>
    http.post(`/conversations/${id}/messages`, { content, type }),
  initiate: (applicationId: string) =>
    http.post('/conversations/initiate', { application_id: applicationId }),
}
