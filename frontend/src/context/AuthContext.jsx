import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  loginRequest,
  meRequest,
  registerRequest,
  tokenStore,
} from '../services/api.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true) // true while restoring a session
  const [notice, setNotice] = useState('') // shown on the login page after a lost session

  // Restore the session on first load (page refresh keeps you logged in)
  useEffect(() => {
    let cancelled = false

    async function restore() {
      if (!tokenStore.get()) {
        setLoading(false)
        return
      }
      try {
        const profile = await meRequest()
        if (!cancelled) setUser(profile)
      } catch (err) {
        tokenStore.clear()
        if (!cancelled) {
          setUser(null)
          // Only explain if the server actually rejected us on a later visit
          if (err?.response?.status === 401) {
            setNotice(err.response?.data?.detail || 'Please sign in again.')
          }
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    restore()
    return () => {
      cancelled = true
    }
  }, [])

  // Expired/invalid token anywhere in the app => logout with an explanation
  useEffect(() => {
    const handleUnauthorized = (event) => {
      const reason = event?.detail?.reason
      tokenStore.clear()
      setUser(null)
      setNotice(
        reason === 'no-token'
          ? 'Your sign-in could not be carried over to the next request. Please sign in again.'
          : 'Your session expired. Please sign in again.',
      )
    }
    window.addEventListener('auth:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized)
  }, [])

  const login = useCallback(async (email, password) => {
    const data = await loginRequest(email, password)
    tokenStore.set(data.access_token)
    setNotice('')
    setUser(data.user)
    return data.user
  }, [])

  const register = useCallback(async (payload) => {
    const data = await registerRequest(payload)
    tokenStore.set(data.access_token)
    setNotice('')
    setUser(data.user)
    return data.user
  }, [])

  const logout = useCallback(() => {
    tokenStore.clear()
    setUser(null)
    setNotice('')
  }, [])

  const value = useMemo(
    () => ({
      user,
      loading,
      login,
      register,
      logout,
      notice,
      clearNotice: () => setNotice(''),
      isAuthenticated: !!user,
    }),
    [user, loading, login, register, logout, notice],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
