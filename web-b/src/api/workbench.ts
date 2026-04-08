import http from './http'

export const workbenchApi = {
  stats: () => http.get('/workbench/stats'),
}
