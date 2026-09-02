import { request } from './http'

export const profileApi = {
  get: () => request('/profile'),
  updateBasic: (data: any) => request('/profile/basic', { method: 'PUT', data }),
  updateResume: (data: any) => request('/profile/resume', { method: 'PUT', data }),
  getPreference: () => request('/profile/preference'),
  updatePreference: (data: any) => request('/profile/preference', { method: 'PUT', data }),
  getStats: () => request('/profile/stats'),
  submitRegistration: (data: any) => request('/profile/submit', { method: 'POST', data }),
  addWorkExperience: (data: any) => request('/profile/work-experiences', { method: 'POST', data }),
  updateWorkExperience: (id: string, data: any) =>
    request(`/profile/work-experiences/${id}`, { method: 'PUT', data }),
  deleteWorkExperience: (id: string) =>
    request(`/profile/work-experiences/${id}`, { method: 'DELETE' }),
}
