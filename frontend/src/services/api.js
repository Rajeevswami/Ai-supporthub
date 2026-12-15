import axios from 'axios'

const TOKEN_KEY = 'supporthub_token'

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
})

// Attach the JWT to every request
api.interceptors.request.use((config) => {
  const token = tokenStore.get()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// If a request fails because the token expired, tell the app to log out.
// AuthContext listens for this event — no hard page reloads.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && tokenStore.get()) {
      window.dispatchEvent(new Event('auth:unauthorized'))
    }
    return Promise.reject(error)
  },
)

/** Turn any axios/FastAPI error into a message safe to show a user. */
export function apiErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const detail = error?.response?.data?.detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail) && detail.length) {
    return detail[0]?.msg?.replace(/^Value error, /, '') || fallback
  }
  if (error?.code === 'ERR_NETWORK') return 'Cannot reach the server. Is the backend running?'
  return fallback
}

// ---- Auth ----
export async function loginRequest(email, password) {
  const { data } = await api.post('/auth/login', { email, password })
  return data
}

export async function registerRequest(payload) {
  const { data } = await api.post('/auth/register', payload)
  return data
}

export async function meRequest() {
  const { data } = await api.get('/auth/me')
  return data
}

// ---- Misc ----
export async function fetchHealth() {
  const { data } = await api.get('/health')
  return data
}

export default api

// ---- Tickets ----
export const ticketsApi = {
  stats: () => api.get('/tickets/stats/summary').then((r) => r.data),
  list: (status) => api.get('/tickets', { params: status ? { status } : {} }).then((r) => r.data),
  get: (id) => api.get(`/tickets/${id}`).then((r) => r.data),
  create: (payload) => api.post('/tickets', payload).then((r) => r.data),
  addMessage: (id, content) => api.post(`/tickets/${id}/messages`, { content }).then((r) => r.data),
  setStatus: (id, status) => api.patch(`/tickets/${id}/status`, { status }).then((r) => r.data),
  rate: (id, rating, comment) =>
    api.post(`/tickets/${id}/rating`, { rating, comment }).then((r) => r.data),
}

// ---- AI assistant ----
export const chatApi = {
  list: () => api.get('/conversations').then((r) => r.data),
  get: (id) => api.get(`/conversations/${id}`).then((r) => r.data),
  start: (firstMessage) =>
    api.post('/conversations', { first_message: firstMessage ?? null }).then((r) => r.data),
  send: (id, content) => api.post(`/conversations/${id}/messages`, { content }).then((r) => r.data),
  escalate: (id) => api.post(`/conversations/${id}/escalate`).then((r) => r.data),
  remove: (id) => api.delete(`/conversations/${id}`).then((r) => r.data),
}
