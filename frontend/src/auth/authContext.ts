import { createContext, useContext } from 'react'
import type { Session } from '../lib/tokenStore'

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous'

export interface AuthContextValue {
  status: AuthStatus
  session: Session | null
  userName: string
  isAdmin: boolean
  login: (email: string, password: string) => Promise<Session>
  register: (fullName: string, email: string, password: string) => Promise<Session>
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>.')
  return context
}
