import { request } from './http'

export const authApi = {
  register: (data: { phone: string; password: string; name?: string }) =>
    request('/auth/register', { method: 'POST', data, auth: false }),

  login: (data: { phone: string; password: string }) =>
    request('/auth/login', { method: 'POST', data, auth: false }),
}
