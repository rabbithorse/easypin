import { request } from './http'

export const jobsApi = {
  list: (params?: any) => request('/jobs', { params }),
  recommend: (params?: any) => request('/jobs/recommend', { params }),
  detail: (id: string) => request(`/jobs/${id}`),
  search: (keyword: string, params?: any) => request('/jobs/search', { params: { q: keyword, ...params } }),
  favorite: (id: string) => request(`/favorites/${id}`, { method: 'POST' }),
  unfavorite: (id: string) => request(`/favorites/${id}`, { method: 'DELETE' }),
  favorites: (params?: any) => request('/favorites', { params }),
}
