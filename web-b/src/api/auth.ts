import http from './http'

export const authApi = {
  login: (data: { phone: string; password: string }) => http.post('/auth/login', data),
  registerCompany: (data: any) => http.post('/auth/register', data),
  me: () => http.get('/auth/me'),
}
