import { useState } from 'react'
import { useAuth } from '../auth/auth-context'
import { todayIso, parseIso } from '../../lib/dates'
import { useMonthlyRecord } from './useMonthlyRecord'
import { MonthCalendar, CalendarLegend } from './MonthCalendar'
import { MonthPager } from './MonthPager'
import { StatsSummary } from './StatsSummary'
import { Timesheet } from './Timesheet'
import { QuarterlyTrend } from './QuarterlyTrend'
import { Banner, Card, PageTitle, Spinner } from '../../components/ui'

export function MyRecord() {
  const { employee } = useAuth()
  const employeeId = employee!.id
  const initial = parseIso(todayIso())
  const [{ year, month }, setMonth] = useState({ year: initial.year, month: initial.month })

  const record = useMonthlyRecord(employeeId, year, month)

  return (
    <div className="flex flex-col gap-5">
      <PageTitle title="My record" subtitle="Your attendance, month by month" />

      <QuarterlyTrend employeeId={employeeId} />

      <Card className="flex flex-col gap-4">
        <MonthPager year={year} month={month} onChange={setMonth} />

        {record.isLoading && <div className="text-accent"><Spinner /></div>}
        {record.isError && <Banner tone="error">Could not load your record.</Banner>}

        {record.stats && (
          <>
            <StatsSummary stats={record.stats} />
            <MonthCalendar days={record.days} />
            <CalendarLegend />
          </>
        )}
      </Card>

      {record.stats && (
        <Card>
          <Timesheet recordsByDate={record.recordsByDate} />
        </Card>
      )}
    </div>
  )
}
