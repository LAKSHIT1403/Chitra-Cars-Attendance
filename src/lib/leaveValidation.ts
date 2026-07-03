// Leave-request validation. A request may not fall on the employee's own weekly off
// or a dealership holiday (CLAUDE.md). Client-side for fast UX; the request still
// can't corrupt history even if bypassed.

import type { WeeklyOffRule } from '../types/domain'
import { addDays, dateRange, type IsoDate } from './dates'
import { isWeeklyOff } from './weeklyOff'

export interface LeaveValidationInput {
  startDate: IsoDate
  endDate: IsoDate
  offRules: WeeklyOffRule[]
  holidayDates: ReadonlySet<IsoDate>
  /** Today's date; required to enforce the advance-notice rule. */
  today?: IsoDate
  /** Leave must start at least this many days from `today` (default 0 = no rule). */
  minNoticeDays?: number
}

/** The earliest start date a request may have, given today and the notice window. */
export function earliestLeaveStart(today: IsoDate, minNoticeDays: number): IsoDate {
  return addDays(today, Math.max(0, minNoticeDays))
}

export interface LeaveValidationResult {
  valid: boolean
  /** Dates within the range that are blocked (weekly off or holiday). */
  blockedDates: IsoDate[]
  /** Count of chargeable days = range length − blocked days. */
  chargeableDays: number
  reason?: string
}

export function validateLeaveRange(input: LeaveValidationInput): LeaveValidationResult {
  const { startDate, endDate, offRules, holidayDates, today, minNoticeDays = 0 } = input

  if (endDate < startDate) {
    return { valid: false, blockedDates: [], chargeableDays: 0, reason: 'End date is before start date.' }
  }

  // Advance-notice rule: the start must be far enough in the future.
  if (today && minNoticeDays > 0) {
    const earliest = earliestLeaveStart(today, minNoticeDays)
    if (startDate < earliest) {
      return {
        valid: false,
        blockedDates: [],
        chargeableDays: 0,
        reason: `Leave must be requested at least ${minNoticeDays} day(s) in advance (earliest start ${earliest}).`,
      }
    }
  }

  const all = dateRange(startDate, endDate)
  const blockedDates = all.filter(
    (d) => holidayDates.has(d) || isWeeklyOff(offRules, d),
  )
  const chargeableDays = all.length - blockedDates.length

  if (blockedDates.length > 0) {
    return {
      valid: false,
      blockedDates,
      chargeableDays,
      reason:
        'Some selected dates fall on a weekly off or holiday and cannot be taken as leave.',
    }
  }

  return { valid: true, blockedDates: [], chargeableDays }
}

/** Inclusive day count of a range (used to check against remaining balance). */
export function rangeDayCount(startDate: IsoDate, endDate: IsoDate): number {
  if (endDate < startDate) return 0
  return dateRange(startDate, endDate).length
}
