import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { loginRequest, logoutRequest, meRequest, registerRequest } from '../api/authApi'
import { setUnauthorizedHandler } from '../lib/api'
import { clearSession, getSession, setSession, subscribeSession } from '../lib/tokenStore'
import type { Session } from '../lib/tokenStore'
import { ROLES } from '../types/api'
import { AuthContext } from './authContext'
import type { AuthContextValue, AuthStatus } from './authContext'

export function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const [session, setSessionState] = useState<Session | null>(() => getSession())
  // A stored token means "maybe" until /auth/me confirms it, so start in loading.
  const [status, setStatus] = useState<AuthStatus>(() =>
    getSession() ? 'loading' : 'anonymous',
  )

  useEffect(() => subscribeSession(setSessionState), [])

  // A failed refresh anywhere in the app funnels here: drop the session and
  // bounce to /login while remembering where the user was.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      setStatus('anonymous')
      const here = `${window.location.pathname}${window.location.search}`
      const redirect = here.startsWith('/login')
        ? '/login'
        : `/login?redirect=${encodeURIComponent(here)}`
      navigate(redirect, { replace: true })
    })
    return () => setUnauthorizedHandler(null)
  }, [navigate])

  // Validate a persisted session on boot. The axios interceptor refreshes an
  // expired access token before this ever sees a 401.
  useEffect(() => {
    if (!getSession()) return

    let cancelled = false
    meRequest()
      .then(() => {
        if (!cancelled) setStatus('authenticated')
      })
      .catch(() => {
        if (cancelled) return
        clearSession()
        setStatus('anonymous')
      })

    return () => {
      cancelled = true
    }
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const next = await loginRequest(email, password)
    setSession(next) // notifies subscribers -> `session` state updates
    setStatus('authenticated')
    return next
  }, [])

  const register = useCallback(
    async (fullName: string, email: string, password: string) => {
      const next = await registerRequest(fullName, email, password)
      setSession(next)
      setStatus('authenticated')
      return next
    },
    [],
  )

  const logout = useCallback(async () => {
    const refreshToken = getSession()?.refreshToken
    if (refreshToken) {
      try {
        await logoutRequest(refreshToken)
      } catch {
        // Already expired or revoked — local cleanup below is what matters.
      }
    }
    clearSession()
    setStatus('anonymous')
    navigate('/login', { replace: true })
  }, [navigate])

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      session,
      userName: session?.fullName?.trim() || session?.email || '',
      isAdmin: Boolean(session?.roles?.some((role) => role === ROLES.admin)),
      login,
      register,
      logout,
    }),
    [status, session, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
