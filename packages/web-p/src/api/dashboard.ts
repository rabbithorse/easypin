import client from './client'

export interface DashboardKPI {
  totalUsers: number
  totalCompanies: number
  totalJobs: number
  totalApplications: number
  totalHired: number
  userGrowthRate: number
  companyGrowthRate: number
  jobGrowthRate: number
}

export interface TrendPoint {
  date: string
  users: number
  companies: number
  jobs: number
  applications: number
  hired: number
}

export interface Alert {
  id: number
  level: 'critical' | 'warning' | 'info'
  type: string
  title: string
  description: string
  triggeredAt: string
  status: 'open' | 'acknowledged' | 'resolved'
  handledBy?: string
}

export const dashboardApi = {
  getKPI: () =>
    client.get<DashboardKPI>('/admin/dashboard/kpi').then((r) => r.data),

  getTrend: (params: { startDate: string; endDate: string; granularity?: 'day' | 'week' | 'month' }) =>
    client.get<TrendPoint[]>('/admin/dashboard/trend', { params }).then((r) => r.data),

  getAlerts: (params?: { status?: string; level?: string; page?: number; pageSize?: number }) =>
    client.get<{ list: Alert[]; total: number }>('/admin/dashboard/alerts', { params }).then((r) => r.data),

  acknowledgeAlert: (id: number) =>
    client.post(`/admin/dashboard/alerts/${id}/acknowledge`).then((r) => r.data),

  resolveAlert: (id: number) =>
    client.post(`/admin/dashboard/alerts/${id}/resolve`).then((r) => r.data),
}
