// Gathers everything needed to resolve one employee's month and computes both the
// monthly stats and a per-day resolved list. Shared by the employee home, My Record,
// and the manager's employee detail — one source of truth for "what happened".

import { useQuery } from '@tanstack/react-query'
import { listWeeklyOffRules } from '../../data/weeklyOffs'
import { listHolidaysInRange } from '../../data/holidays'
import { listApprovedLeaveInRange } from '../../data/leave'
import { listRecordsInRange } from '../../data/attendance'
import { qk } from '../../data/queryKeys'
import { dateRange, datesInMonth, monthBounds, todayIso, type IsoDate } from '../../lib/dates'
import { isWeeklyOff } from '../../lib/weeklyOff'
import { resolveDay, type ResolvedDay } from '../../lib/dayStatus'
import { monthlyStats, type MonthlyStats } from '../../lib/calendar'
import type { AttendanceRecord } from '../../types/domain'

export interface DayEntry {
  date: IsoDate
  resolved: ResolvedDay
}

export interface MonthlyRecord {
  isLoading: boolean
  isError: boolean
  stats: MonthlyStats | null
  days: DayEntry[]
  /** Raw records keyed by date — used by manager corrections to update vs insert. */
  recordsByDate: ReadonlyMap<IsoDate, AttendanceRecord>
}

export function useMonthlyRecord(employeeId: string, year: number, month: number): MonthlyRecord {
  const { start, end } = monthBounds(year, month)

  const offRulesQ = useQuery({
    queryKey: qk.weeklyOffs(employeeId),
    queryFn: () => listWeeklyOffRules(employeeId),
  })
  const holidaysQ = useQuery({
    queryKey: qk.holidaysInRange(start, end),
    queryFn: () => listHolidaysInRange(start, end),
  })
  const leaveQ = useQuery({
    queryKey: qk.approvedLeaveRange(employeeId, start, end),
    queryFn: () => listApprovedLeaveInRange(employeeId, start, end),
  })
  const recordsQ = useQuery({
    queryKey: qk.recordsInRange(employeeId, start, end),
    queryFn: () => listRecordsInRange(employeeId, start, end),
  })

  const isLoading = offRulesQ.isLoading || holidaysQ.isLoading || leaveQ.isLoading || recordsQ.isLoading
  const isError = offRulesQ.isError || holidaysQ.isError || leaveQ.isError || recordsQ.isError

  if (isLoading || isError || !offRulesQ.data || !holidaysQ.data || !leaveQ.data || !recordsQ.data) {
    return { isLoading, isError, stats: null, days: [], recordsByDate: new Map() }
  }

  const offRules = offRulesQ.data
  const holidayDates = new Set(holidaysQ.data.map((h) => h.date))

  const approvedLeaveDates = new Set<IsoDate>()
  for (const req of leaveQ.data) {
    for (const d of dateRange(req.startDate, req.endDate)) {
      if (d >= start && d <= end) approvedLeaveDates.add(d)
    }
  }

  const recordsByDate = new Map<IsoDate, AttendanceRecord>(
    recordsQ.data.map((r) => [r.date, r]),
  )

  const today = todayIso()
  const isCurrentMonth = today >= start && today <= end
  const asOf = isCurrentMonth ? today : end

  const stats = monthlyStats({
    year, month, offRules, holidayDates, approvedLeaveDates, recordsByDate, asOf,
  })

  const days: DayEntry[] = datesInMonth(year, month).map((date) => ({
    date,
    resolved: resolveDay({
      isHoliday: holidayDates.has(date),
      isApprovedLeave: approvedLeaveDates.has(date),
      isWeeklyOff: isWeeklyOff(offRules, date),
      record: recordsByDate.get(date) ?? null,
    }),
  }))

  return { isLoading: false, isError: false, stats, days, recordsByDate }
}
