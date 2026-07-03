import { createContext, useContext } from 'react'
import type { Employee } from '../../types/domain'

export type AuthStatus = 'loading' | 'signedOut' | 'signedIn'

export interface AuthValue {
  status: AuthStatus
  /** The employee profile for the signed-in user. Null while loading/out, or when
   *  a signed-in auth user has no employees row yet (needs a manager to add them). */
  employee: Employee | null
  isManager: boolean
  refresh: () => Promise<void>
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthValue | undefined>(undefined)

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within <AuthProvider>')
  return ctx
}
