import http from './http'

export const getStats = () => http.get('/dashboard/stats')
export const getTrend = (days: number) => http.get('/dashboard/trend', { params: { days } })
export const getAlerts = (params?: any) => http.get('/dashboard/alerts', { params })
