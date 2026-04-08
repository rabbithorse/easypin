import http from './http'

export const calculatorApi = {
  compute: (data: {
    city: string
    province: string
    total_employees: number
    avg_wage_override?: number
    planned_disabled_hires: number
  }) => http.post('/calculator/calculate', data),
  getFundParams: (province: string, city: string) =>
    http.get('/calculator/params', { params: { province, city } }),
}
