import { describe, it, expect } from 'vitest'
import { validateLeaveRange, rangeDayCount, earliestLeaveStart } from './leaveValidation'
import type { WeeklyOffRule } from '../types/domain'

const offRules: WeeklyOffRule[] = [
  { id: 'r1', employeeId: 'e1', effectiveFrom: '2026-01-01', daysOfWeek: [0] }, // Sunday off
]

describe('validateLeaveRange', () => {
  it('accepts a clean range and counts chargeable days', () => {
    const r = validateLeaveRange({
      startDate: '2026-07-06', endDate: '2026-07-08', // Mon–Wed, no Sun/holiday
      offRules, holidayDates: new Set(),
    })
    expect(r.valid).toBe(true)
    expect(r.chargeableDays).toBe(3)
    expect(r.blockedDates).toEqual([])
  })

  it('blocks a range spanning the weekly off', () => {
    const r = validateLeaveRange({
      startDate: '2026-07-03', endDate: '2026-07-06', // includes Sunday July 5
      offRules, holidayDates: new Set(),
    })
    expect(r.valid).toBe(false)
    expect(r.blockedDates).toContain('2026-07-05')
    expect(r.chargeableDays).toBe(3) // 4 days − 1 blocked
  })

  it('blocks a range covering a holiday', () => {
    const r = validateLeaveRange({
      startDate: '2026-07-01', endDate: '2026-07-02',
      offRules, holidayDates: new Set(['2026-07-01']),
    })
    expect(r.valid).toBe(false)
    expect(r.blockedDates).toEqual(['2026-07-01'])
  })

  it('rejects an inverted range', () => {
    const r = validateLeaveRange({
      startDate: '2026-07-10', endDate: '2026-07-05',
      offRules, holidayDates: new Set(),
    })
    expect(r.valid).toBe(false)
    expect(r.reason).toMatch(/before/i)
  })

  it('rangeDayCount is inclusive and guards inverted ranges', () => {
    expect(rangeDayCount('2026-07-06', '2026-07-08')).toBe(3)
    expect(rangeDayCount('2026-07-06', '2026-07-06')).toBe(1)
    expect(rangeDayCount('2026-07-08', '2026-07-06')).toBe(0)
  })

  it('rejects a start inside the advance-notice window', () => {
    const r = validateLeaveRange({
      startDate: '2026-07-06', endDate: '2026-07-06', // 3 days from today
      offRules: [], holidayDates: new Set(),
      today: '2026-07-03', minNoticeDays: 7,
    })
    expect(r.valid).toBe(false)
    expect(r.reason).toMatch(/in advance/i)
  })

  it('accepts a start on/after the earliest allowed date', () => {
    const r = validateLeaveRange({
      startDate: '2026-07-10', endDate: '2026-07-10', // exactly today + 7
      offRules: [], holidayDates: new Set(),
      today: '2026-07-03', minNoticeDays: 7,
    })
    expect(r.valid).toBe(true)
    expect(r.chargeableDays).toBe(1)
  })
})

describe('earliestLeaveStart', () => {
  it('adds the notice window to today', () => {
    expect(earliestLeaveStart('2026-07-03', 7)).toBe('2026-07-10')
    expect(earliestLeaveStart('2026-07-28', 7)).toBe('2026-08-04') // month rollover
    expect(earliestLeaveStart('2026-07-03', 0)).toBe('2026-07-03')
  })
})
