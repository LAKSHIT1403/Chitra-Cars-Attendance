import { describe, it, expect } from 'vitest'
import { toCsv } from './csv'

describe('toCsv', () => {
  it('joins rows with CRLF and cells with commas', () => {
    expect(toCsv([['a', 'b'], ['c', 'd']])).toBe('a,b\r\nc,d')
  })

  it('quotes fields containing commas, quotes or newlines', () => {
    expect(toCsv([['Ravi, Jr', 'ok']])).toBe('"Ravi, Jr",ok')
    expect(toCsv([['say "hi"']])).toBe('"say ""hi"""')
    expect(toCsv([['line1\nline2']])).toBe('"line1\nline2"')
  })

  it('renders numbers and blanks for null/undefined', () => {
    expect(toCsv([[1, null, undefined, 0]])).toBe('1,,,0')
  })
})
