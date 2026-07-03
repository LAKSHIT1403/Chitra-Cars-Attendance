import { useQuery } from '@tanstack/react-query'
import { listAuditEntries } from '../../data/audit'
import { listEmployees } from '../../data/employees'
import { qk } from '../../data/queryKeys'
import type { AuditEntry } from '../../types/domain'
import { Banner, Card, EmptyState, PageTitle, Skeleton } from '../../components/ui'

function summarize(entry: AuditEntry): string {
  const oldV = entry.oldValue as Record<string, unknown> | null
  const newV = entry.newValue as Record<string, unknown> | null
  if (entry.targetTable === 'attendance_records') {
    const from = oldV?.status ?? '—'
    const to = newV?.status ?? '(deleted)'
    return `status ${String(from)} → ${String(to)}`
  }
  if (entry.targetTable === 'leave_requests') {
    return `leave ${String(newV?.status ?? '')}`
  }
  return ''
}

export function CorrectionsLog() {
  const auditQ = useQuery({ queryKey: qk.audit, queryFn: () => listAuditEntries(200) })
  const employeesQ = useQuery({ queryKey: qk.employees, queryFn: () => listEmployees(true) })

  const actorName = (id: string | null) =>
    id ? employeesQ.data?.find((e) => e.id === id)?.name ?? 'Unknown' : 'System'

  return (
    <div className="flex flex-col gap-5">
      <PageTitle title="Corrections log" subtitle="Every audited change — who, when, old → new" />
      <Card>
        {auditQ.isLoading && <Skeleton className="h-40 w-full" />}
        {auditQ.isError && <Banner tone="error">Could not load the log.</Banner>}
        {auditQ.data && auditQ.data.length === 0 && <EmptyState>No corrections recorded yet.</EmptyState>}
        {auditQ.data && auditQ.data.length > 0 && (
          <ul className="divide-y divide-ceramic">
            {auditQ.data.map((e) => (
              <li key={e.id} className="py-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">{e.action}</span>
                  <span className="text-xs text-ink-soft">{new Date(e.createdAt).toLocaleString()}</span>
                </div>
                <p className="text-sm text-ink-soft">
                  by {actorName(e.actorId)}
                  {summarize(e) && ` · ${summarize(e)}`}
                  {e.note && ` · "${e.note}"`}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}
