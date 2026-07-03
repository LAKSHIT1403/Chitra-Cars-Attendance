// Per-employee weekly offs with forward-only history. Computing any date must use
// the rule that was *effective on that date* — never the newest rule — so past
// months' percentages never shift when a schedule changes (CLAUDE.md domain rules).

import type { WeeklyOffRule } from '../types/domain'
import { dayOfWeek, type IsoDate } from './dates'

/**
 * The off day-numbers (0=Sun..6=Sat) in effect on `date`: the rule with the latest
 * effective_from that is <= date. Returns [] if no rule applies yet on that date.
 */
export function effectiveOffDays(rules: WeeklyOffRule[], date: IsoDate): number[] {
  let best: WeeklyOffRule | undefined
  for (const r of rules) {
    if (r.effectiveFrom <= date) {
      if (!best || r.effectiveFrom > best.effectiveFrom) best = r
    }
  }
  return best ? best.daysOfWeek : []
}

/** Is `date` a weekly off for this employee, per the rule effective then? */
export function isWeeklyOff(rules: WeeklyOffRule[], date: IsoDate): boolean {
  return effectiveOffDays(rules, date).includes(dayOfWeek(date))
}

/** Short weekday labels indexed 0=Sun..6=Sat (matches day-of-week numbers). */
export const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

/** Human list of off-day numbers, e.g. [0,4] → "Sun, Thu"; empty → "None". */
export function formatOffDays(days: number[]): string {
  if (days.length === 0) return 'None'
  return days.slice().sort((a, b) => a - b).map((d) => WEEKDAY_LABELS[d]).join(', ')
}
