import http from './http'

// Articles
export const getArticles = (params?: any) => http.get('/content/articles', { params })
export const getArticle = (id: string) => http.get(`/content/articles/${id}`)
export const createArticle = (data: any) => http.post('/content/articles', data)
export const updateArticle = (id: string, data: any) => http.put(`/content/articles/${id}`, data)
export const deleteArticle = (id: string) => http.delete(`/content/articles/${id}`)

// FAQs
export const getFaqs = (params?: any) => http.get('/content/faqs', { params })
export const createFaq = (data: any) => http.post('/content/faqs', data)
export const updateFaq = (id: string, data: any) => http.put(`/content/faqs/${id}`, data)
export const deleteFaq = (id: string) => http.delete(`/content/faqs/${id}`)

// Recommend strategies
export const getStrategies = (params?: any) => http.get('/content/recommend-strategies', { params })
export const createStrategy = (data: any) => http.post('/content/recommend-strategies', data)
export const deleteStrategy = (id: string) => http.delete(`/content/recommend-strategies/${id}`)
export const toggleStrategy = (id: string, enabled: boolean) =>
  http.patch(`/content/recommend-strategies/${id}/toggle`, { enabled })
