// Employee roster. Managers create/update; deactivate (never delete — attendance
// history FKs are on delete restrict). RLS enforces manager-only writes server-side.

import { supabase } from './supabase'
import { must } from './util'
import { toEmployee } from './mappers'
import type { Employee, Role } from '../types/domain'

export async function listEmployees(includeInactive = true): Promise<Employee[]> {
  let query = supabase.from('employees').select('*').order('name')
  if (!includeInactive) query = query.eq('active', true)
  const rows = must(await query)
  return rows.map(toEmployee)
}

export async function getEmployee(id: string): Promise<Employee> {
  const row = must(await supabase.from('employees').select('*').eq('id', id).single())
  return toEmployee(row)
}

export interface NewEmployee {
  authUserId: string
  name: string
  phone?: string | null
  role: Role
  joinDate?: string
}

export async function createEmployee(input: NewEmployee): Promise<Employee> {
  const row = must(
    await supabase
      .from('employees')
      .insert({
        auth_user_id: input.authUserId,
        name: input.name,
        phone: input.phone ?? null,
        role: input.role,
        ...(input.joinDate ? { join_date: input.joinDate } : {}),
      })
      .select('*')
      .single(),
  )
  return toEmployee(row)
}

export interface EmployeePatch {
  name?: string
  phone?: string | null
  role?: Role
  active?: boolean
}

export async function updateEmployee(id: string, patch: EmployeePatch): Promise<Employee> {
  const row = must(
    await supabase.from('employees').update(patch).eq('id', id).select('*').single(),
  )
  return toEmployee(row)
}

export async function setEmployeeActive(id: string, active: boolean): Promise<Employee> {
  return updateEmployee(id, { active })
}
