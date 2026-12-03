import type { AuthResponse } from '../types/api'

/**
 * The API returns everything the UI needs to render a session, so we keep the
 * `AuthResponse` itself as the session. Persisted in localStorage so a refresh
 * (or a new tab) does not log the user out. The access token lives 15 minutes;
 * the axios layer transparently refreshes it with the refresh token.
 */
export type Session = AuthResponse

const STORAGE_KEY = 'jobtrackr.session'

type SessionListener = (session: Session | null) => void

const listeners = new Set<SessionListener>()

function readFromStorage(): Session | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<Session> | null
    if (!parsed?.accessToken || !parsed.refreshToken) return null
    return {
      accessToken: parsed.accessToken,
      refreshToken: parsed.refreshToken,
      expiresAt: parsed.expiresAt ?? '',
      email: parsed.email ?? '',
      fullName: parsed.fullName ?? '',
      roles: parsed.roles ?? [],
    }
  } catch {
    // Corrupt or blocked storage must never crash the app.
    return null
  }
}

let current: Session | null = readFromStorage()

function emit(): void {
  for (const listener of listeners) listener(current)
}

export function getSession(): Session | null {
  return current
}

export function setSession(session: Session): void {
  current = session
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
  } catch {
    // Private mode / quota: keep the in-memory session for this tab.
  }
  emit()
}

export function patchSession(patch: Partial<Session>): void {
  if (!current) return
  setSession({ ...current, ...patch })
}

export function clearSession(): void {
  current = null
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // ignore
  }
  emit()
}

export function subscribeSession(listener: SessionListener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function hasRole(session: Session | null, role: string): boolean {
  return Boolean(session?.roles?.some((r) => r.toLowerCase() === role.toLowerCase()))
}
