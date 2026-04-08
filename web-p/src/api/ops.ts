import http from './http'

// Fund parameters
export const getFundParams = (params?: any) => http.get('/ops/fund-params', { params })
export const updateFundParam = (id: string, data: any) => http.put(`/ops/fund-params/${id}`, data)

// Push tasks
export const getPushTasks = (params?: any) => http.get('/ops/push-tasks', { params })
export const createPushTask = (data: any) => http.post('/ops/push-tasks', data)
export const deletePushTask = (id: string) => http.delete(`/ops/push-tasks/${id}`)

// Contracts
export const getContracts = (params?: any) => http.get('/ops/contracts', { params })
