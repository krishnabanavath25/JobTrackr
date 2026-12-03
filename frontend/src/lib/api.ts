import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'
import type { ApiProblem, AuthResponse } from '../types/api'
import { clearSession, getSession, setSession } from './tokenStore'

const baseURL = import.meta.env.VITE_API_BASE_URL?.trim() || '/api'

export const api = axios.create({
  baseURL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 20_000,
})

/** Endpoints that must never trigger the refresh-and-retry dance. */
const NO_REFRESH_PATHS = ['/auth/login', '/auth/register', '/auth/refresh']

type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean }

let unauthorizedHandler: (() => void) | null = null

/** Registered by AuthProvider so a dead session can redirect through the router. */
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler
}

function notifyUnauthorized(): void {
  if (unauthorizedHandler) unauthorizedHandler()
  else if (typeof window !== 'undefined') window.location.replace('/login')
}

export function getApiBaseUrl(): string {
  return baseURL
}

/** Attach the bearer token to every outgoing request. */
api.interceptors.request.use((config) => {
  const token = getSession()?.accessToken
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

/**
 * Single-flight refresh: if ten requests 401 at once, exactly one refresh call
 * goes out and the rest await it. Without this you get a refresh-token stampede
 * and, with rotation enabled, nine of them invalidating the tenth.
 */
let refreshPromise: Promise<AuthResponse> | null = null

async function refreshAccessToken(): Promise<AuthResponse> {
  const refreshToken = getSession()?.refreshToken
  if (!refreshToken) throw new Error('No refresh token available.')

  refreshPromise ??= (async () => {
    try {
      // Bare axios on purpose: the `api` instance would attach the stale token
      // and recurse into this same interceptor.
      const { data } = await axios.post<AuthResponse>(
        `${baseURL}/auth/refresh`,
        { refreshToken },
        { headers: { 'Content-Type': 'application/json' }, timeout: 20_000 },
      )
      setSession(data)
      return data
    } finally {
      refreshPromise = null
    }
  })()

  return refreshPromise
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as RetriableConfig | undefined
    const url = config?.url ?? ''
    const isAuthCall = NO_REFRESH_PATHS.some((path) => url.includes(path))

    if (error.response?.status === 401 && config && !config._retried && !isAuthCall) {
      config._retried = true
      try {
        const refreshed = await refreshAccessToken()
        config.headers.Authorization = `Bearer ${refreshed.accessToken}`
        return await api(config)
      } catch {
        clearSession()
        notifyUnauthorized()
      }
    }

    return Promise.reject(error)
  },
)

/** Turn any thrown value into a message worth showing a human. */
export function getErrorMessage(
  error: unknown,
  fallback = 'Something went wrong. Please try again.',
): string {
  if (!axios.isAxiosError(error)) {
    return error instanceof Error && error.message ? error.message : fallback
  }

  if (error.code === 'ECONNABORTED') {
    return 'The request timed out. Please try again.'
  }

  if (!error.response) {
    return 'Cannot reach the API. Is the backend running on http://localhost:5229?'
  }

  const data = error.response.data as ApiProblem | string | undefined

  if (typeof data === 'string' && data.trim()) return data

  if (data && typeof data === 'object') {
    const { errors, title, detail } = data

    if (Array.isArray(errors) && errors.length > 0) return errors.join(' ')
    if (errors && typeof errors === 'object') {
      const messages = Object.values(errors).flat().filter(Boolean)
      if (messages.length > 0) return messages.join(' ')
    }
    if (title) return title
    if (detail) return detail
  }

  return error.response.status === 404
    ? 'That record no longer exists.'
    : fallback
}
