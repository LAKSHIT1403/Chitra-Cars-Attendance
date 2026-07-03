import { describe, it, expect } from 'vitest'
import { effectiveOffDays, isWeeklyOff } from './weeklyOff'
import type { WeeklyOffRule } from '../types/domain'

const rule = (id: string, effectiveFrom: string, daysOfWeek: number[]): WeeklyOffRule => ({
  id, employeeId: 'e1', effectiveFrom, daysOfWeek,
})

describe('weeklyOff (forward-only history)', () => {
  it('returns [] when no rule is effective yet', () => {
    const rules = [rule('r1', '2026-07-01', [0])]
    expect(effectiveOffDays(rules, '2026-06-30')).toEqual([])
    expect(isWeeklyOff(rules, '2026-06-30')).toBe(false)
  })

  it('uses the rule effective on the date, not the newest rule', () => {
    // Tuesday off until July, then Wednesday off from July 1.
    const rules = [
      rule('r1', '2026-01-01', [2]),
      rule('r2', '2026-07-01', [3]),
    ]
    // June 30 is a Tuesday → off under r1
    expect(effectiveOffDays(rules, '2026-06-30')).toEqual([2])
    expect(isWeeklyOff(rules, '2026-06-30')).toBe(true)
    // July 1 is a Wednesday → off under r2 (r1 no longer applies)
    expect(effectiveOffDays(rules, '2026-07-01')).toEqual([3])
    expect(isWeeklyOff(rules, '2026-07-01')).toBe(true)
    // A June Wednesday is NOT off (r1 was Tuesday); a July Tuesday is NOT off
    expect(isWeeklyOff(rules, '2026-06-24')).toBe(false) // Wed in June
    expect(isWeeklyOff(rules, '2026-07-07')).toBe(false) // Tue in July
  })

  it('supports multiple off days in one rule', () => {
    const rules = [rule('r1', '2026-01-01', [0, 6])] // Sun + Sat
    expect(isWeeklyOff(rules, '2026-07-04')).toBe(true) // Sat
    expect(isWeeklyOff(rules, '2026-07-05')).toBe(true) // Sun
    expect(isWeeklyOff(rules, '2026-07-06')).toBe(false) // Mon
  })

  it('unordered rules still pick the latest effective', () => {
    const rules = [
      rule('r2', '2026-07-01', [3]),
      rule('r1', '2026-01-01', [2]),
    ]
    expect(effectiveOffDays(rules, '2026-08-01')).toEqual([3])
  })
})
