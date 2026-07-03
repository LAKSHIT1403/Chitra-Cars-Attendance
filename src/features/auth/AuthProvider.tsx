import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../data/supabase'
import { getCurrentEmployee, signOut as signOutData } from '../../data/auth'
import type { Employee } from '../../types/domain'
import { AuthContext, type AuthStatus, type AuthValue } from './auth-context'

/**
 * Holds the Supabase session AND the employee profile (which carries the role).
 * The role is always read from the database, never trusted from client state, so
 * UI gating here is only convenience — RLS is the real enforcement.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading')
  const [employee, setEmployee] = useState<Employee | null>(null)

  const loadProfile = useCallback(async () => {
    const emp = await getCurrentEmployee()
    setEmployee(emp)
    setStatus(emp || (await supabase.auth.getSession()).data.session ? 'signedIn' : 'signedOut')
  }, [])

  const refresh = useCallback(async () => {
    const { data } = await supabase.auth.getSession()
    if (!data.session) {
      setEmployee(null)
      setStatus('signedOut')
      return
    }
    await loadProfile()
  }, [loadProfile])

  const signOut = useCallback(async () => {
    await signOutData()
    setEmployee(null)
    setStatus('signedOut')
  }, [])

  useEffect(() => {
    // Initial resolve + react to future sign-in/out events.
    void refresh()
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        setEmployee(null)
        setStatus('signedOut')
      } else {
        void loadProfile()
      }
    })
    return () => sub.subscription.unsubscribe()
  }, [refresh, loadProfile])

  const value: AuthValue = {
    status,
    employee,
    isManager: employee?.role === 'manager',
    refresh,
    signOut,
  }

  return <AuthContext value={value}>{children}</AuthContext>
}
