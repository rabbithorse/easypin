import { request } from './http'

export const conversationsApi = {
  list: () => request('/conversations'),
  initiate: (jobId: string) =>
    request('/conversations/initiate', { method: 'POST', data: { job_id: jobId } }),
  messages: (id: string, params?: any) => request(`/conversations/${id}/messages`, { params }),
  send: (id: string, content: string, type = 'TEXT') =>
    request(`/conversations/${id}/messages`, { method: 'POST', data: { content, type } }),
}
