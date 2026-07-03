// Pure date helpers. Dates are 'YYYY-MM-DD' strings throughout (matching Postgres
// `date`), computed in UTC so day-of-week matches Postgres `extract(dow from date)`
// regardless of the browser timezone. No Date-with-local-time surprises.

export type IsoDate = string // 'YYYY-MM-DD'

/** Parse a 'YYYY-MM-DD' into its numeric parts. */
export function parseIso(date: IsoDate): { year: number; month: number; day: number } {
  const [y, m, d] = date.split('-').map(Number)
  return { year: y, month: m, day: d }
}

/** Format numeric parts back to 'YYYY-MM-DD' (month is 1-based). */
export function toIso(year: number, month: number, day: number): IsoDate {
  const mm = String(month).padStart(2, '0')
  const dd = String(day).padStart(2, '0')
  return `${year}-${mm}-${dd}`
}

/** Day of week for a calendar date: 0=Sunday .. 6=Saturday (matches Postgres). */
export function dayOfWeek(date: IsoDate): number {
  const { year, month, day } = parseIso(date)
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay()
}

/** Number of days in a month (month is 1-based). */
export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

/** Every date of a month as 'YYYY-MM-DD', in order. */
export function datesInMonth(year: number, month: number): IsoDate[] {
  const n = daysInMonth(year, month)
  const out: IsoDate[] = []
  for (let d = 1; d <= n; d++) out.push(toIso(year, month, d))
  return out
}

/** Inclusive range of dates between two 'YYYY-MM-DD' strings (start <= end). */
export function dateRange(start: IsoDate, end: IsoDate): IsoDate[] {
  const out: IsoDate[] = []
  const s = parseIso(start)
  const e = parseIso(end)
  const cur = new Date(Date.UTC(s.year, s.month - 1, s.day))
  const stop = new Date(Date.UTC(e.year, e.month - 1, e.day))
  while (cur <= stop) {
    out.push(toIso(cur.getUTCFullYear(), cur.getUTCMonth() + 1, cur.getUTCDate()))
    cur.setUTCDate(cur.getUTCDate() + 1)
  }
  return out
}

/** `date` shifted by `n` days (n may be negative). Returns 'YYYY-MM-DD'. */
export function addDays(date: IsoDate, n: number): IsoDate {
  const { year, month, day } = parseIso(date)
  const d = new Date(Date.UTC(year, month - 1, day))
  d.setUTCDate(d.getUTCDate() + n)
  return toIso(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate())
}

/** Compare two ISO dates as strings works because the format is zero-padded. */
export function isBefore(a: IsoDate, b: IsoDate): boolean {
  return a < b
}
export function isSameOrBefore(a: IsoDate, b: IsoDate): boolean {
  return a <= b
}

/** Today's calendar date in the given timezone offset-free (browser local). */
export function todayIso(now: Date = new Date()): IsoDate {
  return toIso(now.getFullYear(), now.getMonth() + 1, now.getDate())
}

/** First and last date of the month containing `date`. */
export function monthBounds(year: number, month: number): { start: IsoDate; end: IsoDate } {
  return { start: toIso(year, month, 1), end: toIso(year, month, daysInMonth(year, month)) }
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]
export function monthName(month: number): string {
  return MONTHS[month - 1] ?? ''
}

/** Step back `n` months from (year, month). Returns 1-based month. */
export function addMonths(year: number, month: number, delta: number): { year: number; month: number } {
  const zero = year * 12 + (month - 1) + delta
  return { year: Math.floor(zero / 12), month: (zero % 12 + 12) % 12 + 1 }
}
