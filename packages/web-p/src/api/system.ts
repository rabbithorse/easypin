import client from './client'

export interface Role {
  id: number
  name: string
  code: string
  description: string
  permissions: string[]
  userCount: number
  createdAt: string
}

export interface Permission {
  code: string
  name: string
  group: string
  description?: string
}

export interface DictCategory {
  id: number
  code: string
  name: string
  description?: string
  sortOrder: number
  items: DictItem[]
}

export interface DictItem {
  id: number
  categoryId: number
  label: string
  value: string
  sortOrder: number
  extra?: string
  status: 'active' | 'inactive'
}

export interface AuditLog {
  id: number
  operatorId: number
  operatorName: string
  action: string
  resource: string
  resourceId?: string
  detail: string
  ip: string
  userAgent: string
  createdAt: string
  status: 'success' | 'failure'
}

export const systemApi = {
  // Auth
  login: (data: { username: string; password: string }) =>
    client.post<{ token: string; user: any }>('/admin/auth/login', data).then((r) => r.data),
  logout: () =>
    client.post('/admin/auth/logout').then((r) => r.data),
  getProfile: () =>
    client.get('/admin/auth/profile').then((r) => r.data),

  // Roles
  listRoles: () =>
    client.get<Role[]>('/admin/system/roles').then((r) => r.data),
  createRole: (data: Partial<Role>) =>
    client.post<Role>('/admin/system/roles', data).then((r) => r.data),
  updateRole: (id: number, data: Partial<Role>) =>
    client.put<Role>(`/admin/system/roles/${id}`, data).then((r) => r.data),
  deleteRole: (id: number) =>
    client.delete(`/admin/system/roles/${id}`).then((r) => r.data),
  listPermissions: () =>
    client.get<Permission[]>('/admin/system/permissions').then((r) => r.data),

  // Dict
  listDictCategories: () =>
    client.get<DictCategory[]>('/admin/system/dict/categories').then((r) => r.data),
  createDictCategory: (data: Partial<DictCategory>) =>
    client.post<DictCategory>('/admin/system/dict/categories', data).then((r) => r.data),
  updateDictCategory: (id: number, data: Partial<DictCategory>) =>
    client.put<DictCategory>(`/admin/system/dict/categories/${id}`, data).then((r) => r.data),
  deleteDictCategory: (id: number) =>
    client.delete(`/admin/system/dict/categories/${id}`).then((r) => r.data),
  createDictItem: (data: Partial<DictItem>) =>
    client.post<DictItem>('/admin/system/dict/items', data).then((r) => r.data),
  updateDictItem: (id: number, data: Partial<DictItem>) =>
    client.put<DictItem>(`/admin/system/dict/items/${id}`, data).then((r) => r.data),
  deleteDictItem: (id: number) =>
    client.delete(`/admin/system/dict/items/${id}`).then((r) => r.data),
  reorderDictItems: (data: { id: number; sortOrder: number }[]) =>
    client.post('/admin/system/dict/items/reorder', data).then((r) => r.data),

  // Audit logs
  listAuditLogs: (params?: any) =>
    client.get<{ list: AuditLog[]; total: number }>('/admin/system/audit-logs', { params }).then((r) => r.data),
}
