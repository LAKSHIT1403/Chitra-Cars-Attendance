import { describe, it, expect } from 'vitest'
import { resolveDay, statusLabel } from './dayStatus'
import type { AttendanceRecord } from '../types/domain'

const present = (over: Partial<AttendanceRecord> = {}): AttendanceRecord => ({
  id: 'a1', employeeId: 'e1', date: '2026-07-01', status: 'present',
  checkInTime: '2026-07-01T09:20:00Z', checkOutTime: null, breakStart: null, breakEnd: null,
  late: false, workedOnOffDay: false,
  source: 'geo', checkInLat: null, checkInLng: null, markedBy: 'e1', note: null,
  ...over,
})

describe('resolveDay precedence: holiday > leave > off > record > unmarked', () => {
  it('holiday wins over everything', () => {
    const r = resolveDay({ isHoliday: true, isApprovedLeave: true, isWeeklyOff: true, record: present() })
    expect(r.status).toBe('holiday')
  })

  it('approved leave beats weekly off and a record', () => {
    const r = resolveDay({ isHoliday: false, isApprovedLeave: true, isWeeklyOff: true, record: present() })
    expect(r.status).toBe('leave')
  })

  it('weekly off beats an attendance record, but flags worked-on-off-day', () => {
    const r = resolveDay({ isHoliday: false, isApprovedLeave: false, isWeeklyOff: true, record: present() })
    expect(r.status).toBe('off')
    expect(r.workedOnOffDay).toBe(true)
  })

  it('present record on a normal day, preserving late flag', () => {
    const r = resolveDay({ isHoliday: false, isApprovedLeave: false, isWeeklyOff: false, record: present({ late: true }) })
    expect(r.status).toBe('present')
    expect(r.late).toBe(true)
    expect(r.checkInTime).toBe('2026-07-01T09:20:00Z')
  })

  it('explicit absent record', () => {
    const r = resolveDay({ isHoliday: false, isApprovedLeave: false, isWeeklyOff: false, record: present({ status: 'absent', checkInTime: null }) })
    expect(r.status).toBe('absent')
  })

  it('no record on a working day → unmarked', () => {
    const r = resolveDay({ isHoliday: false, isApprovedLeave: false, isWeeklyOff: false, record: null })
    expect(r.status).toBe('unmarked')
  })

  it('off day with no record is not worked-on-off-day', () => {
    const r = resolveDay({ isHoliday: false, isApprovedLeave: false, isWeeklyOff: true, record: null })
    expect(r.status).toBe('off')
    expect(r.workedOnOffDay).toBe(false)
  })

  it('labels', () => {
    expect(statusLabel('present')).toBe('Present')
    expect(statusLabel('unmarked')).toBe('Not yet marked')
    expect(statusLabel('off')).toBe('Weekly off')
  })
})
