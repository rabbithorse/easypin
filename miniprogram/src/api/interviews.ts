import { request } from './http'

export const interviewsApi = {
  list: () => request('/interviews'),
  detail: (id: string) => request(`/interviews/${id}`),
  confirm: (id: string) => request(`/interviews/${id}/confirm`, { method: 'PATCH' }),
  decline: (id: string, reason: string) =>
    request(`/interviews/${id}/decline`, { method: 'PATCH', data: { reason } }),
  negotiate: (id: string, data: { proposed_time: string; note?: string }) =>
    request(`/interviews/${id}/negotiate`, { method: 'PATCH', data }),
}
