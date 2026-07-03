// Resolve the single status for one employee on one day.
// Precedence (CLAUDE.md): holiday > approved leave > weekly off > attendance record
// > unmarked. A check-in on the employee's own off day resolves to `off` but carries
// a `workedOnOffDay` flag (recorded only in V1 — no comp-off math).

import type { AttendanceRecord, DayStatus } from '../types/domain'

export interface DayResolutionInput {
  isHoliday: boolean
  isApprovedLeave: boolean
  isWeeklyOff: boolean
  record?: AttendanceRecord | null
}

export interface ResolvedDay {
  status: DayStatus
  late: boolean
  workedOnOffDay: boolean
  checkInTime: string | null
}

export function resolveDay(input: DayResolutionInput): ResolvedDay {
  const { isHoliday, isApprovedLeave, isWeeklyOff, record } = input
  const workedOnOffDay = isWeeklyOff && !!record && record.status === 'present'

  if (isHoliday) {
    return { status: 'holiday', late: false, workedOnOffDay, checkInTime: record?.checkInTime ?? null }
  }
  if (isApprovedLeave) {
    return { status: 'leave', late: false, workedOnOffDay, checkInTime: null }
  }
  if (isWeeklyOff) {
    return { status: 'off', late: false, workedOnOffDay, checkInTime: record?.checkInTime ?? null }
  }
  if (record) {
    if (record.status === 'present') {
      return { status: 'present', late: record.late, workedOnOffDay: false, checkInTime: record.checkInTime }
    }
    if (record.status === 'leave') {
      return { status: 'leave', late: false, workedOnOffDay: false, checkInTime: null }
    }
    return { status: 'absent', late: false, workedOnOffDay: false, checkInTime: null }
  }
  return { status: 'unmarked', late: false, workedOnOffDay: false, checkInTime: null }
}

/** Human label for a resolved status (used across Today view, records, badges). */
export function statusLabel(status: DayStatus): string {
  switch (status) {
    case 'present': return 'Present'
    case 'absent': return 'Absent'
    case 'leave': return 'On leave'
    case 'off': return 'Weekly off'
    case 'holiday': return 'Holiday'
    case 'unmarked': return 'Not yet marked'
  }
}
