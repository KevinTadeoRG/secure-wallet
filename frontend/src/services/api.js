/**
 * Axios instance configured to hit the backend API.
 * The Vite dev-server proxies /api → http://localhost:8000
 * so no absolute URL is needed for local development.
 */
import axios from 'axios'

const api = axios.create({
  baseURL: '/api/v1',
  headers: { 'Content-Type': 'application/json' },
})

// ── Request interceptor: attach JWT from localStorage ─────────────────
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// ── Response interceptor: redirect to login on 401 ───────────────────
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('access_token')
      // Avoid redirect loop on login/register pages
      if (!window.location.pathname.includes('/login') &&
          !window.location.pathname.includes('/register')) {
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  }
)

// ── Auth ──────────────────────────────────────────────────────────────
export const authApi = {
  register: (data) => api.post('/auth/register', data),
  login:    (data) => api.post('/auth/login',    data),
  logout:   ()     => api.post('/auth/logout'),
  me:       ()     => api.get('/users/me'),
}

// ── Payment methods ───────────────────────────────────────────────────
export const paymentApi = {
  list:   (params) => api.get('/payment-methods/', { params }),
  get:    (id)     => api.get(`/payment-methods/${id}`),
  create: (data)   => api.post('/payment-methods/', data),
  setStatus: (id, status) =>
    api.patch(`/payment-methods/${id}/status`, { status }),
  delete: (id)     => api.delete(`/payment-methods/${id}`),
}

export default api
