import { describe, it, expect } from 'vitest'
import { breakMinutes, netWorkedMinutes, formatDuration } from './workHours'

const at = (h: number, m = 0) => `2026-07-03T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00Z`

describe('breakMinutes', () => {
  it('is zero without a complete break', () => {
    expect(breakMinutes({ breakStart: null, breakEnd: null })).toBe(0)
    expect(breakMinutes({ breakStart: at(13), breakEnd: null })).toBe(0)
  })
  it('measures a complete break', () => {
    expect(breakMinutes({ breakStart: at(13, 0), breakEnd: at(13, 45) })).toBe(45)
  })
})

describe('netWorkedMinutes', () => {
  it('is null until both punches exist', () => {
    expect(netWorkedMinutes({ checkInTime: null, checkOutTime: null, breakStart: null, breakEnd: null })).toBeNull()
    expect(netWorkedMinutes({ checkInTime: at(9), checkOutTime: null, breakStart: null, breakEnd: null })).toBeNull()
  })
  it('subtracts the lunch break from gross time', () => {
    // 09:30 → 18:00 = 510m, minus 45m break = 465m
    expect(
      netWorkedMinutes({ checkInTime: at(9, 30), checkOutTime: at(18, 0), breakStart: at(13, 0), breakEnd: at(13, 45) }),
    ).toBe(465)
  })
  it('handles a day with no break', () => {
    expect(
      netWorkedMinutes({ checkInTime: at(9, 0), checkOutTime: at(17, 0), breakStart: null, breakEnd: null }),
    ).toBe(480)
  })
  it('never goes negative', () => {
    expect(
      netWorkedMinutes({ checkInTime: at(18, 0), checkOutTime: at(9, 0), breakStart: null, breakEnd: null }),
    ).toBe(0)
  })
})

describe('formatDuration', () => {
  it('formats hours and minutes', () => {
    expect(formatDuration(465)).toBe('7h 45m')
    expect(formatDuration(480)).toBe('8h')
    expect(formatDuration(45)).toBe('45m')
    expect(formatDuration(0)).toBe('0m')
    expect(formatDuration(null)).toBe('—')
  })
})
