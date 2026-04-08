import http from './http'

// Roles
export const getRoles = () => http.get('/system/roles')
export const createRole = (data: any) => http.post('/system/roles', data)
export const deleteRole = (id: string) => http.delete(`/system/roles/${id}`)
export const getRolePermissions = (roleId: string) =>
  http.get(`/system/roles/${roleId}/permissions`)
export const setRolePermissions = (roleId: string, permissionIds: string[]) =>
  http.put(`/system/roles/${roleId}/permissions`, { permission_ids: permissionIds })

// Permissions
export const getPermissions = () => http.get('/system/permissions')
export const createPermission = (data: any) => http.post('/system/permissions', data)
export const deletePermission = (id: string) => http.delete(`/system/permissions/${id}`)

// Admin users
export const getAdmins = (params?: any) => http.get('/system/admins', { params })
export const createAdmin = (data: any) => http.post('/system/admins', data)
export const updateAdmin = (id: string, data: any) => http.put(`/system/admins/${id}`, data)
export const deleteAdmin = (id: string) => http.delete(`/system/admins/${id}`)

// Data dicts
export const getDataDicts = (params?: any) => http.get('/system/data-dicts', { params })
export const createDataDict = (data: any) => http.post('/system/data-dicts', data)
export const updateDataDict = (id: string, data: any) => http.put(`/system/data-dicts/${id}`, data)
export const deleteDataDict = (id: string) => http.delete(`/system/data-dicts/${id}`)

// Audit logs
export const getAuditLogs = (params?: any) => http.get('/system/audit-logs', { params })
