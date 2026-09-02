import http from './http'

export const calculatorApi = {
  compute: (data: {
    city: string
    province: string
    total_employees: number
    avg_wage_override?: number
    planned_disabled_hires: number
  }) => http.post('/calculator/calculate', {
    city: data.city,
    total_employees: data.total_employees,
    actual_disabled_count: data.planned_disabled_hires,
  }),
  getFundParams: (province: string, city: string) =>
    http.get('/calculator/params', { params: { province, city } }),
}
