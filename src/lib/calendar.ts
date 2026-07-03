// Working-days calendar + monthly tally per employee. This is the number that
// decides salaries, so the rules here are exact (CLAUDE.md "Domain rules"):
//   working days = calendar days − weekly offs − holidays − approved leave
//   percentage   = present ÷ working days   (unapproved absence counts as absent)
// Weekly offs use the rule effective on each date (forward-only history).
// `asOf` caps the denominator so an in-progress month shows a running % and future
// days are never counted.

import type { AttendanceRecord, WeeklyOffRule } from '../types/domain'
import { datesInMonth, monthBounds, type IsoDate } from './dates'
import { isWeeklyOff } from './weeklyOff'
import { resolveDay } from './dayStatus'
import { percentage as computePercentage } from './percentage'

export interface MonthlyStatsInput {
  year: number
  month: number // 1-based
  offRules: WeeklyOffRule[]
  holidayDates: ReadonlySet<IsoDate>
  approvedLeaveDates: ReadonlySet<IsoDate>
  recordsByDate: ReadonlyMap<IsoDate, AttendanceRecord>
  /** Cap the denominator at this date (defaults to the month's last day). */
  asOf?: IsoDate
}

export interface MonthlyStats {
  workingDays: number
  present: number
  absent: number // workingDays − present (bundles explicit-absent + unmarked past days)
  unmarked: number // working days with no record yet (subset of absent), for live views
  leave: number
  off: number
  holiday: number
  late: number
  workedOnOffDay: number
  percentage: number | null
}

export function monthlyStats(input: MonthlyStatsInput): MonthlyStats {
  const { year, month, offRules, holidayDates, approvedLeaveDates, recordsByDate } = input
  const asOf = input.asOf ?? monthBounds(year, month).end

  let workingDays = 0
  let present = 0
  let unmarked = 0
  let leave = 0
  let off = 0
  let holiday = 0
  let late = 0
  let workedOnOffDay = 0

  for (const date of datesInMonth(year, month)) {
    if (date > asOf) break // future days are not counted at all

    const record = recordsByDate.get(date) ?? null
    const resolved = resolveDay({
      isHoliday: holidayDates.has(date),
      isApprovedLeave: approvedLeaveDates.has(date),
      isWeeklyOff: isWeeklyOff(offRules, date),
      record,
    })

    if (resolved.workedOnOffDay) workedOnOffDay++
    if (resolved.late) late++

    switch (resolved.status) {
      case 'holiday':
        holiday++
        break
      case 'leave':
        leave++
        break
      case 'off':
        off++
        break
      case 'present':
        workingDays++
        present++
        break
      case 'absent':
        workingDays++
        break
      case 'unmarked':
        workingDays++
        unmarked++
        break
    }
  }

  return {
    workingDays,
    present,
    absent: workingDays - present,
    unmarked,
    leave,
    off,
    holiday,
    late,
    workedOnOffDay,
    percentage: computePercentage(present, workingDays),
  }
}
