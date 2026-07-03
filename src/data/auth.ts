// Auth access (the only place auth methods are called). Role is NOT read here —
// it lives in the employees table and is loaded by the AuthProvider so it can never
// be spoofed from the client.

import { supabase } from './supabase'
import { toEmployee } from './mappers'
import type { Employee } from '../types/domain'

export async function signIn(email: string, password: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw new Error(error.message)
}

export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut()
  if (error) throw new Error(error.message)
}

export async function getSessionUserId(): Promise<string | null> {
  const { data } = await supabase.auth.getSession()
  return data.session?.user.id ?? null
}

/** The employee row for the signed-in auth user (id, role, name, …), or null. */
export async function getCurrentEmployee(): Promise<Employee | null> {
  const authUserId = await getSessionUserId()
  if (!authUserId) return null
  const { data, error } = await supabase
    .from('employees')
    .select('*')
    .eq('auth_user_id', authUserId)
    .maybeSingle()
  if (error) throw new Error(error.message)
  return data ? toEmployee(data) : null
}
