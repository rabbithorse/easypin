import client from './client'

export interface Policy {
  id: number
  title: string
  category: string
  region: string
  source: string
  summary: string
  content: string
  publishedAt?: string
  status: 'draft' | 'published' | 'archived'
  createdBy: string
  createdAt: string
  updatedAt: string
}

export interface FAQ {
  id: number
  categoryId: number
  categoryName: string
  question: string
  answer: string
  sortOrder: number
  status: 'active' | 'inactive'
  createdAt: string
}

export interface FAQCategory {
  id: number
  name: string
  sortOrder: number
  faqs?: FAQ[]
}

export const contentApi = {
  // Policies
  listPolicies: (params?: any) =>
    client.get<{ list: Policy[]; total: number }>('/admin/content/policies', { params }).then((r) => r.data),
  createPolicy: (data: Partial<Policy>) =>
    client.post<Policy>('/admin/content/policies', data).then((r) => r.data),
  updatePolicy: (id: number, data: Partial<Policy>) =>
    client.put<Policy>(`/admin/content/policies/${id}`, data).then((r) => r.data),
  deletePolicy: (id: number) =>
    client.delete(`/admin/content/policies/${id}`).then((r) => r.data),
  publishPolicy: (id: number) =>
    client.post(`/admin/content/policies/${id}/publish`).then((r) => r.data),

  // FAQ Categories
  listFAQCategories: () =>
    client.get<FAQCategory[]>('/admin/content/faq/categories').then((r) => r.data),
  createFAQCategory: (data: Partial<FAQCategory>) =>
    client.post<FAQCategory>('/admin/content/faq/categories', data).then((r) => r.data),
  updateFAQCategory: (id: number, data: Partial<FAQCategory>) =>
    client.put<FAQCategory>(`/admin/content/faq/categories/${id}`, data).then((r) => r.data),
  deleteFAQCategory: (id: number) =>
    client.delete(`/admin/content/faq/categories/${id}`).then((r) => r.data),

  // FAQs
  listFAQs: (params?: any) =>
    client.get<{ list: FAQ[]; total: number }>('/admin/content/faq', { params }).then((r) => r.data),
  createFAQ: (data: Partial<FAQ>) =>
    client.post<FAQ>('/admin/content/faq', data).then((r) => r.data),
  updateFAQ: (id: number, data: Partial<FAQ>) =>
    client.put<FAQ>(`/admin/content/faq/${id}`, data).then((r) => r.data),
  deleteFAQ: (id: number) =>
    client.delete(`/admin/content/faq/${id}`).then((r) => r.data),
  reorderFAQ: (data: { id: number; sortOrder: number }[]) =>
    client.post('/admin/content/faq/reorder', data).then((r) => r.data),
}
