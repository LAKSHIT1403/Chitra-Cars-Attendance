import { describe, it, expect } from 'vitest'
import { monthlyStats } from './calendar'
import type { AttendanceRecord, WeeklyOffRule } from '../types/domain'

const rule = (effectiveFrom: string, daysOfWeek: number[]): WeeklyOffRule => ({
  id: 'r-' + effectiveFrom, employeeId: 'e1', effectiveFrom, daysOfWeek,
})

const rec = (date: string, over: Partial<AttendanceRecord> = {}): AttendanceRecord => ({
  id: 'a-' + date, employeeId: 'e1', date, status: 'present', checkInTime: date + 'T09:20:00Z',
  checkOutTime: null, breakStart: null, breakEnd: null,
  late: false, workedOnOffDay: false, source: 'geo', checkInLat: null, checkInLng: null,
  markedBy: 'e1', note: null, ...over,
})

const mapOf = (records: AttendanceRecord[]) =>
  new Map(records.map((r) => [r.date, r]))

describe('monthlyStats — running (in-progress) month', () => {
  // July 2026: Sundays are 5,12,19,26. July 4 = Saturday.
  const offRules = [rule('2026-01-01', [0])] // Sunday off
  const holidays = new Set(['2026-07-04']) // a Saturday holiday
  const leave = new Set(['2026-07-06', '2026-07-07']) // Mon+Tue approved leave

  const records = mapOf([
    rec('2026-07-01'), rec('2026-07-02'), rec('2026-07-03'),
    rec('2026-07-08'), rec('2026-07-09'),
    // 2026-07-10 intentionally left unmarked
  ])

  const stats = monthlyStats({
    year: 2026, month: 7, offRules,
    holidayDates: holidays, approvedLeaveDates: leave,
    recordsByDate: records, asOf: '2026-07-10',
  })

  it('excludes weekly offs, holidays and approved leave from working days', () => {
    // Days 1..10: working = 1,2,3,8,9,10 (6). off=5(Sun). holiday=4. leave=6,7.
    expect(stats.workingDays).toBe(6)
    expect(stats.off).toBe(1)
    expect(stats.holiday).toBe(1)
    expect(stats.leave).toBe(2)
  })

  it('present = numerator; unmarked working day counts as absent', () => {
    expect(stats.present).toBe(5)
    expect(stats.unmarked).toBe(1) // July 10
    expect(stats.absent).toBe(1) // workingDays - present
  })

  it('percentage = round(present / workingDays)', () => {
    expect(stats.percentage).toBe(83) // 5/6 = 83.3
  })

  it('does not count days after asOf', () => {
    // Nothing from July 11..31 is tallied.
    expect(stats.workingDays + stats.off + stats.holiday + stats.leave).toBe(10)
  })
})

describe('monthlyStats — completed month treats unmarked as absent', () => {
  const offRules = [rule('2026-01-01', [0, 6])] // Sat+Sun off
  const records = mapOf([rec('2026-07-01'), rec('2026-07-02')]) // only 2 present all month

  const stats = monthlyStats({
    year: 2026, month: 7, offRules,
    holidayDates: new Set(), approvedLeaveDates: new Set(),
    recordsByDate: records,
    // asOf omitted → month end
  })

  it('all weekday non-present days become absent', () => {
    // July 2026 weekdays (Mon–Fri) = 23. present = 2 → absent = 21.
    expect(stats.workingDays).toBe(23)
    expect(stats.present).toBe(2)
    expect(stats.absent).toBe(21)
    expect(stats.percentage).toBe(9) // 2/23 = 8.7
  })
})

describe('monthlyStats — late and worked-on-off-day counting', () => {
  const offRules = [rule('2026-01-01', [0])] // Sunday off
  const records = mapOf([
    rec('2026-07-01', { late: true }),
    rec('2026-07-05', { workedOnOffDay: true }), // checked in on a Sunday off
  ])
  const stats = monthlyStats({
    year: 2026, month: 7, offRules,
    holidayDates: new Set(), approvedLeaveDates: new Set(),
    recordsByDate: records, asOf: '2026-07-05',
  })

  it('counts late separately and does not count off-day work as present', () => {
    expect(stats.late).toBe(1)
    expect(stats.workedOnOffDay).toBe(1)
    // Working days July 1..5 minus Sunday(5) = 1,2,3,4 → 4. present only July 1.
    expect(stats.workingDays).toBe(4)
    expect(stats.present).toBe(1)
    expect(stats.off).toBe(1)
  })
})

describe('monthlyStats — divide-by-zero guard', () => {
  it('a month that is entirely offs has null percentage', () => {
    const offRules = [rule('2026-01-01', [0, 1, 2, 3, 4, 5, 6])] // every day off
    const stats = monthlyStats({
      year: 2026, month: 7, offRules,
      holidayDates: new Set(), approvedLeaveDates: new Set(),
      recordsByDate: new Map(),
    })
    expect(stats.workingDays).toBe(0)
    expect(stats.percentage).toBeNull()
  })
})
