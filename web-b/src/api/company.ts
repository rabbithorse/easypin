import http from './http'

export const companyApi = {
  get: () => http.get('/company'),
  update: (data: any) => http.put('/company', data),
  uploadLogo: (file: File) => {
    const fd = new FormData()
    fd.append('file', file)
    return http.post('/company/logo', fd)
  },
  uploadLicense: (file: File) => {
    const fd = new FormData()
    fd.append('file', file)
    return http.post('/company/license', fd)
  },
}
