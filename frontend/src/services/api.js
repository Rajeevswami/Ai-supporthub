import axios from 'axios'

const STORAGE_KEY = 'supporthub_token'

/* ---------------------------------------------------------------------------
 * Token storage.
 *
 * The token is kept in memory as the source of truth and mirrored into
 * localStorage as a best-effort convenience (so a refresh keeps you signed in).
 *
 * Why: in embedded/iframe previews and private-mode browsers, localStorage can
 * be blocked or partitioned per load. When that happens a token written at
 * login is not readable a moment later, requests go out with no Authorization
 * header, and the API answers 401 — which looks like "login is broken".
 * Keeping it in memory makes the session immune to that.
 * ------------------------------------------------------------------------- */

function safeRead() {
  try {
    return window.localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

function safeWrite(token) {
  try {
    window.localStorage.setItem(STORAGE_KEY, token)
    return true
  } catch {
    return false
  }
}

function safeClear() {
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    /* nothing we can do */
  }
}

let memoryToken = safeRead()

export const tokenStore = {
  get: () => memoryToken || safeRead(),
  set: (token) => {
    memoryToken = token
    safeWrite(token)
  },
  clear: () => {
    memoryToken = null
    safeClear()
  },
  /** True when the browser refuses to persist the token (private mode / sandbox). */
  storageBlocked: () => {
    try {
      window.localStorage.setItem('__probe__', '1')
      window.localStorage.removeItem('__probe__')
      return false
    } catch {
      return true
    }
  },
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
})

// Attach the JWT to every request
api.interceptors.request.use((config) => {
  const token = tokenStore.get()
  if (token) {
    config.headers = config.headers || {}
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// A 401 anywhere (except while signing in) means the session is dead.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const url = error.config?.url || ''
    const isSignInCall = url.includes('/auth/login') || url.includes('/auth/register')

    if (status === 401 && !isSignInCall) {
      const hadToken = !!tokenStore.get()
      tokenStore.clear()
      window.dispatchEvent(
        new CustomEvent('auth:unauthorized', {
          detail: {
            // Tells the UI which message to show. `no-token` means the browser
            // never sent a credential — usually blocked storage or a stale tab.
            reason: hadToken ? 'expired' : 'no-token',
          },
        }),
      )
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

export default api
