import { describe, it, expect } from 'vitest'
import {
  dayOfWeek, daysInMonth, datesInMonth, dateRange, toIso, parseIso,
  monthBounds, addMonths, todayIso,
} from './dates'

describe('dates', () => {
  it('day-of-week matches Postgres (0=Sun..6=Sat), timezone-independent', () => {
    expect(dayOfWeek('2026-07-01')).toBe(3) // Wednesday
    expect(dayOfWeek('2026-07-02')).toBe(4) // Thursday
    expect(dayOfWeek('2026-07-05')).toBe(0) // Sunday
    expect(dayOfWeek('2026-07-04')).toBe(6) // Saturday
  })

  it('daysInMonth handles leap February', () => {
    expect(daysInMonth(2026, 2)).toBe(28)
    expect(daysInMonth(2024, 2)).toBe(29)
    expect(daysInMonth(2026, 7)).toBe(31)
  })

  it('datesInMonth returns every day in order', () => {
    const d = datesInMonth(2026, 2)
    expect(d).toHaveLength(28)
    expect(d[0]).toBe('2026-02-01')
    expect(d[27]).toBe('2026-02-28')
  })

  it('dateRange is inclusive and crosses month boundaries', () => {
    expect(dateRange('2026-06-29', '2026-07-02')).toEqual([
      '2026-06-29', '2026-06-30', '2026-07-01', '2026-07-02',
    ])
    expect(dateRange('2026-07-05', '2026-07-05')).toEqual(['2026-07-05'])
  })

  it('toIso / parseIso round-trip with zero padding', () => {
    expect(toIso(2026, 3, 5)).toBe('2026-03-05')
    expect(parseIso('2026-03-05')).toEqual({ year: 2026, month: 3, day: 5 })
  })

  it('monthBounds', () => {
    expect(monthBounds(2026, 2)).toEqual({ start: '2026-02-01', end: '2026-02-28' })
  })

  it('addMonths steps backward across year boundary', () => {
    expect(addMonths(2026, 1, -1)).toEqual({ year: 2025, month: 12 })
    expect(addMonths(2026, 7, -3)).toEqual({ year: 2026, month: 4 })
    expect(addMonths(2026, 12, 1)).toEqual({ year: 2027, month: 1 })
  })

  it('todayIso formats from a Date', () => {
    expect(todayIso(new Date(2026, 6, 2))).toBe('2026-07-02')
  })
})
