// Leave types, balances, requests and decisions. Approval decrements the year's
// balance via a DB trigger (also audited); declining does not. Single-level approval.

import { supabase } from './supabase'
import { must } from './util'
import { toLeaveType, toLeaveBalance, toLeaveRequest } from './mappers'
import type { LeaveBalance, LeaveRequest, LeaveType } from '../types/domain'

export async function listLeaveTypes(): Promise<LeaveType[]> {
  const rows = must(await supabase.from('leave_types').select('*').order('name'))
  return rows.map(toLeaveType)
}

export async function upsertLeaveType(name: string, annualQuota: number): Promise<LeaveType> {
  const row = must(
    await supabase
      .from('leave_types')
      .upsert({ name, annual_quota: annualQuota }, { onConflict: 'name' })
      .select('*')
      .single(),
  )
  return toLeaveType(row)
}

export async function getBalances(employeeId: string, year: number): Promise<LeaveBalance[]> {
  const rows = must(
    await supabase
      .from('leave_balances')
      .select('*')
      .eq('employee_id', employeeId)
      .eq('year', year),
  )
  return rows.map(toLeaveBalance)
}

/** Upsert a balance row (admin seeds/adjusts quotas per employee per year). */
export async function setBalance(
  employeeId: string,
  leaveTypeId: string,
  year: number,
  remaining: number,
): Promise<LeaveBalance> {
  const row = must(
    await supabase
      .from('leave_balances')
      .upsert(
        { employee_id: employeeId, leave_type_id: leaveTypeId, year, remaining },
        { onConflict: 'employee_id,leave_type_id,year' },
      )
      .select('*')
      .single(),
  )
  return toLeaveBalance(row)
}

/** Seed a fresh employee's balances for a year from each leave type's annual quota. */
export async function seedBalances(employeeId: string, year: number): Promise<void> {
  const types = await listLeaveTypes()
  const rows = types.map((t) => ({
    employee_id: employeeId,
    leave_type_id: t.id,
    year,
    remaining: t.annualQuota,
  }))
  const { error } = await supabase
    .from('leave_balances')
    .upsert(rows, { onConflict: 'employee_id,leave_type_id,year' })
  if (error) throw new Error(error.message)
}

export interface NewLeaveRequest {
  employeeId: string
  leaveTypeId: string
  startDate: string
  endDate: string
  reason: string | null
}

export async function createLeaveRequest(input: NewLeaveRequest): Promise<LeaveRequest> {
  const row = must(
    await supabase
      .from('leave_requests')
      .insert({
        employee_id: input.employeeId,
        leave_type_id: input.leaveTypeId,
        start_date: input.startDate,
        end_date: input.endDate,
        reason: input.reason,
      })
      .select('*')
      .single(),
  )
  return toLeaveRequest(row)
}

export async function listMyLeaveRequests(employeeId: string): Promise<LeaveRequest[]> {
  const rows = must(
    await supabase
      .from('leave_requests')
      .select('*')
      .eq('employee_id', employeeId)
      .order('created_at', { ascending: false }),
  )
  return rows.map(toLeaveRequest)
}

export async function listPendingLeaveRequests(): Promise<LeaveRequest[]> {
  const rows = must(
    await supabase
      .from('leave_requests')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: true }),
  )
  return rows.map(toLeaveRequest)
}

/** Approved leave overlapping [start, end] for one employee (for status/percentage). */
export async function listApprovedLeaveInRange(
  employeeId: string,
  start: string,
  end: string,
): Promise<LeaveRequest[]> {
  const rows = must(
    await supabase
      .from('leave_requests')
      .select('*')
      .eq('employee_id', employeeId)
      .eq('status', 'approved')
      .lte('start_date', end)
      .gte('end_date', start),
  )
  return rows.map(toLeaveRequest)
}

/** Approved leave overlapping [start, end] for everyone (Today view / reports). */
export async function listAllApprovedLeaveInRange(
  start: string,
  end: string,
): Promise<LeaveRequest[]> {
  const rows = must(
    await supabase
      .from('leave_requests')
      .select('*')
      .eq('status', 'approved')
      .lte('start_date', end)
      .gte('end_date', start),
  )
  return rows.map(toLeaveRequest)
}

export async function decideLeave(
  id: string,
  decision: 'approved' | 'declined',
  deciderId: string,
  note: string | null,
): Promise<LeaveRequest> {
  const row = must(
    await supabase
      .from('leave_requests')
      .update({ status: decision, decided_by: deciderId, decision_note: note })
      .eq('id', id)
      .select('*')
      .single(),
  )
  return toLeaveRequest(row)
}
