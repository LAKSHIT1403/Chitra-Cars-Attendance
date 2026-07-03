// Attendance records. Self check-ins go ONLY through the server-validating RPCs
// (check_in_geo / check_in_qr) — never a direct insert — so geofence/QR rules and
// server time can't be bypassed. Managers correct via update/insert (audited by DB
// trigger).

import { supabase } from './supabase'
import { must } from './util'
import { toAttendanceRecord } from './mappers'
import type { AttendanceRecord, StoredAttendanceStatus } from '../types/domain'

export async function checkInGeo(lat: number, lng: number): Promise<AttendanceRecord> {
  const row = must(await supabase.rpc('check_in_geo', { p_lat: lat, p_lng: lng }))
  return toAttendanceRecord(row)
}

export async function checkInQr(
  token: string,
  coords?: { lat: number; lng: number },
): Promise<AttendanceRecord> {
  const row = must(
    await supabase.rpc('check_in_qr', {
      p_token: token,
      p_lat: coords?.lat ?? undefined,
      p_lng: coords?.lng ?? undefined,
    }),
  )
  return toAttendanceRecord(row)
}

// Check-out and lunch break go through server RPCs too (never a direct update — RLS
// has no self-update policy). These are NOT geofenced; coordinates are recorded only.
export async function checkOut(coords?: { lat: number; lng: number }): Promise<AttendanceRecord> {
  const row = must(
    await supabase.rpc('check_out', { p_lat: coords?.lat ?? undefined, p_lng: coords?.lng ?? undefined }),
  )
  return toAttendanceRecord(row)
}

export async function startBreak(): Promise<AttendanceRecord> {
  const row = must(await supabase.rpc('start_break'))
  return toAttendanceRecord(row)
}

export async function endBreak(): Promise<AttendanceRecord> {
  const row = must(await supabase.rpc('end_break'))
  return toAttendanceRecord(row)
}

export async function getRecordForDate(
  employeeId: string,
  date: string,
): Promise<AttendanceRecord | null> {
  const { data, error } = await supabase
    .from('attendance_records')
    .select('*')
    .eq('employee_id', employeeId)
    .eq('date', date)
    .maybeSingle()
  if (error) throw new Error(error.message)
  return data ? toAttendanceRecord(data) : null
}

/** All records on a single date (managers see everyone — for the Today view). */
export async function listRecordsForDate(date: string): Promise<AttendanceRecord[]> {
  const rows = must(
    await supabase.from('attendance_records').select('*').eq('date', date),
  )
  return rows.map(toAttendanceRecord)
}

export async function listRecordsInRange(
  employeeId: string,
  start: string,
  end: string,
): Promise<AttendanceRecord[]> {
  const rows = must(
    await supabase
      .from('attendance_records')
      .select('*')
      .eq('employee_id', employeeId)
      .gte('date', start)
      .lte('date', end)
      .order('date'),
  )
  return rows.map(toAttendanceRecord)
}

/** Every employee's records within a range (manager reports / all-month views). */
export async function listAllRecordsInRange(
  start: string,
  end: string,
): Promise<AttendanceRecord[]> {
  const rows = must(
    await supabase
      .from('attendance_records')
      .select('*')
      .gte('date', start)
      .lte('date', end)
      .order('date'),
  )
  return rows.map(toAttendanceRecord)
}

export interface ManagerMarkInput {
  employeeId: string
  date: string
  status: StoredAttendanceStatus
  note: string // required for the audit story
}

/** Manager marks/creates a record (source = manager). Audited by DB trigger. */
export async function managerMark(input: ManagerMarkInput): Promise<AttendanceRecord> {
  const row = must(
    await supabase
      .from('attendance_records')
      .insert({
        employee_id: input.employeeId,
        date: input.date,
        status: input.status,
        source: 'manager',
        note: input.note,
      })
      .select('*')
      .single(),
  )
  return toAttendanceRecord(row)
}

/** Manager correction of an existing record. The audit trigger records old→new. */
export async function correctRecord(
  id: string,
  patch: { status?: StoredAttendanceStatus; late?: boolean; note: string },
): Promise<AttendanceRecord> {
  const row = must(
    await supabase
      .from('attendance_records')
      .update({
        ...(patch.status !== undefined ? { status: patch.status } : {}),
        ...(patch.late !== undefined ? { late: patch.late } : {}),
        note: patch.note,
      })
      .eq('id', id)
      .select('*')
      .single(),
  )
  return toAttendanceRecord(row)
}
