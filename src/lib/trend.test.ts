import { describe, it, expect } from 'vitest'
import { trend, trendLabel } from './trend'

describe('trend', () => {
  it('improving when latest exceeds prior beyond the stable band', () => {
    expect(trend([80, 85, 92])).toBe('improving')
  })

  it('slipping when latest falls beyond the stable band', () => {
    expect(trend([92, 90, 80])).toBe('slipping')
  })

  it('stable within the band', () => {
    expect(trend([90, 91])).toBe('stable')
    expect(trend([90, 92])).toBe('stable') // exactly +2 → within band
  })

  it('stable when fewer than two defined values', () => {
    expect(trend([])).toBe('stable')
    expect(trend([88])).toBe('stable')
    expect(trend([null, 88])).toBe('stable')
  })

  it('ignores nulls, using the last two defined months', () => {
    expect(trend([70, null, 95])).toBe('improving')
  })

  it('labels', () => {
    expect(trendLabel('improving')).toBe('Improving')
    expect(trendLabel('slipping')).toBe('Slipping')
  })
})
