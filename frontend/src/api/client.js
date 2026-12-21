import axios from 'axios'

export const TOKEN_KEY = 'medimind_token'

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api' })

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// An expired/invalid token on a protected call sends the user back to the login page.
api.interceptors.response.use(
  (r) => r,
  (error) => {
    const url = error.config?.url || ''
    if (error.response?.status === 401 && !url.startsWith('/auth/')) {
      localStorage.removeItem(TOKEN_KEY)
      window.dispatchEvent(new Event('medimind:unauthorized'))
    }
    return Promise.reject(error)
  },
)

/** Turns any axios error into a short, user-safe message. */
export function errorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const data = error?.response?.data
  if (data?.errors && Object.keys(data.errors).length) return Object.values(data.errors)[0]
  if (data?.message) return data.message
  if (error?.code === 'ERR_NETWORK') return 'Cannot reach the server. Is the backend running?'
  return fallback
}

export const authApi = {
  register: (body) => api.post('/auth/register', body).then((r) => r.data),
  login: (body) => api.post('/auth/login', body).then((r) => r.data),
}
export const accountApi = {
  me: () => api.get('/account').then((r) => r.data),
  update: (body) => api.put('/account', body).then((r) => r.data),
  password: (body) => api.put('/account/password', body),
  privacy: (body) => api.put('/account/privacy', body).then((r) => r.data),
  audit: () => api.get('/account/audit').then((r) => r.data),
  remove: (password) => api.delete('/account', { data: { password } }),
}
export const profileApi = {
  get: () => api.get('/profile').then((r) => r.data),
  update: (body) => api.put('/profile', body).then((r) => r.data),
}
export const documentApi = {
  list: (params) => api.get('/documents', { params }).then((r) => r.data),
  upload: (formData) => api.post('/documents', formData).then((r) => r.data),
  analysis: (id) => api.get(`/documents/${id}/analysis`).then((r) => r.data),
  regenerate: (id) => api.post(`/documents/${id}/summary`).then((r) => r.data),
  remove: (id) => api.delete(`/documents/${id}`),
  download: async (id, filename) => {
    const res = await api.get(`/documents/${id}/file`, { responseType: 'blob' })
    const url = URL.createObjectURL(res.data)
    const a = document.createElement('a')
    a.href = url
    a.download = filename || 'document'
    a.click()
    URL.revokeObjectURL(url)
  },
}
export const insightsApi = {
  dashboard: () => api.get('/dashboard').then((r) => r.data),
  trendOptions: () => api.get('/trends/parameters').then((r) => r.data),
  trend: (params) => api.get('/trends', { params }).then((r) => r.data),
}
export const chatApi = {
  sessions: () => api.get('/chat/sessions').then((r) => r.data),
  messages: (id) => api.get(`/chat/sessions/${id}/messages`).then((r) => r.data),
  send: (body) => api.post('/chat/messages', body).then((r) => r.data),
  remove: (id) => api.delete(`/chat/sessions/${id}`),
}

export default api
