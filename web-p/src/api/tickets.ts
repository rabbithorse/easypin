import http from './http'

export const getTickets = (params?: any) => http.get('/tickets', { params })
export const getTicket = (id: string) => http.get(`/tickets/${id}`)
export const replyTicket = (id: string, content: string) =>
  http.patch(`/tickets/${id}/reply`, { content })
export const assignTicket = (id: string, assigneeId: string) =>
  http.patch(`/tickets/${id}/assign`, { assignee_id: assigneeId })
