import { describe, it, expect } from 'vitest'
import { percentage, formatPercentage } from './percentage'

describe('percentage', () => {
  it('rounds to nearest integer', () => {
    expect(percentage(5, 6)).toBe(83)
    expect(percentage(2, 3)).toBe(67)
    expect(percentage(23, 23)).toBe(100)
    expect(percentage(0, 10)).toBe(0)
  })

  it('returns null for zero or negative working days', () => {
    expect(percentage(0, 0)).toBeNull()
    expect(percentage(3, 0)).toBeNull()
    expect(percentage(1, -1)).toBeNull()
  })

  it('formats', () => {
    expect(formatPercentage(92)).toBe('92%')
    expect(formatPercentage(null)).toBe('—')
  })
})
