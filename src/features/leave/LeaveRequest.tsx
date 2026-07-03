import { useMemo, useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../auth/auth-context'
import { createLeaveRequest, getBalances, listLeaveTypes, listMyLeaveRequests } from '../../data/leave'
import { listWeeklyOffRules } from '../../data/weeklyOffs'
import { listHolidays } from '../../data/holidays'
import { getSettings } from '../../data/settings'
import { qk } from '../../data/queryKeys'
import { todayIso, parseIso } from '../../lib/dates'
import { validateLeaveRange, earliestLeaveStart } from '../../lib/leaveValidation'
import { Banner, Button, Card, Field, Input, PageTitle, Select, Skeleton } from '../../components/ui'

const statusBadge: Record<string, string> = {
  pending: 'badge-unmarked',
  approved: 'badge-present',
  declined: 'badge-absent',
}

export function LeaveRequest() {
  const { employee } = useAuth()
  const employeeId = employee!.id
  const year = parseIso(todayIso()).year
  const queryClient = useQueryClient()

  const typesQ = useQuery({ queryKey: qk.leaveTypes, queryFn: listLeaveTypes })
  const balancesQ = useQuery({ queryKey: qk.balances(employeeId, year), queryFn: () => getBalances(employeeId, year) })
  const offRulesQ = useQuery({ queryKey: qk.weeklyOffs(employeeId), queryFn: () => listWeeklyOffRules(employeeId) })
  const holidaysQ = useQuery({ queryKey: qk.holidays, queryFn: listHolidays })
  const settingsQ = useQuery({ queryKey: qk.settings, queryFn: getSettings })
  const myLeaveQ = useQuery({ queryKey: qk.myLeave(employeeId), queryFn: () => listMyLeaveRequests(employeeId) })

  const noticeDays = settingsQ.data?.leaveNoticeDays ?? 7
  const earliestStart = earliestLeaveStart(todayIso(), noticeDays)

  const [leaveTypeId, setLeaveTypeId] = useState('')
  const [startDate, setStartDate] = useState(todayIso())
  const [endDate, setEndDate] = useState(todayIso())
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)

  const selectedType = typesQ.data?.find((t) => t.id === (leaveTypeId || typesQ.data?.[0]?.id))
  const effectiveTypeId = leaveTypeId || typesQ.data?.[0]?.id || ''
  const balance = balancesQ.data?.find((b) => b.leaveTypeId === effectiveTypeId)

  const validation = useMemo(() => {
    if (!offRulesQ.data || !holidaysQ.data) return null
    return validateLeaveRange({
      startDate,
      endDate,
      offRules: offRulesQ.data,
      holidayDates: new Set(holidaysQ.data.map((h) => h.date)),
      today: todayIso(),
      minNoticeDays: noticeDays,
    })
  }, [startDate, endDate, offRulesQ.data, holidaysQ.data, noticeDays])

  const overBalance =
    balance !== undefined && validation !== null && validation.chargeableDays > balance.remaining

  const submit = useMutation({
    mutationFn: () =>
      createLeaveRequest({ employeeId, leaveTypeId: effectiveTypeId, startDate, endDate, reason: reason.trim() || null }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: qk.myLeave(employeeId) })
      setReason('')
      setError(null)
    },
    onError: (err) => setError(err instanceof Error ? err.message : 'Could not submit request'),
  })

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (validation && !validation.valid) {
      setError(validation.reason ?? 'Invalid dates.')
      return
    }
    if (overBalance) {
      setError('This request exceeds your remaining balance.')
      return
    }
    setError(null)
    submit.mutate()
  }

  const loading = typesQ.isLoading || balancesQ.isLoading || offRulesQ.isLoading || holidaysQ.isLoading || settingsQ.isLoading

  return (
    <div className="flex flex-col gap-6">
      <PageTitle title="Leave" subtitle="Request time off and track your requests" />

      <Card>
        <h2 className="mb-3 text-base font-semibold">Request leave</h2>
        {loading ? (
          <Skeleton className="h-48 w-full" />
        ) : (
          <form className="flex flex-col gap-3" onSubmit={onSubmit}>
            <Field label="Leave type" htmlFor="ltype">
              <Select id="ltype" value={effectiveTypeId} onChange={(e) => setLeaveTypeId(e.target.value)}>
                {typesQ.data?.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </Select>
            </Field>

            <p className="text-sm text-ink-soft">
              Remaining {selectedType?.name}: <span className="font-semibold text-ink">{balance ? balance.remaining : selectedType?.annualQuota ?? 0}</span>
            </p>

            <div className="grid grid-cols-2 gap-3">
              <Field label="From" htmlFor="from">
                <Input id="from" type="date" min={earliestStart} value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              </Field>
              <Field label="To" htmlFor="to">
                <Input id="to" type="date" min={earliestStart} value={endDate} onChange={(e) => setEndDate(e.target.value)} />
              </Field>
            </div>
            <p className="text-xs text-ink-soft">
              Leave must be requested at least {noticeDays} days in advance — earliest start <span className="font-semibold text-ink">{earliestStart}</span>.
            </p>

            <Field label="Reason" htmlFor="reason">
              <Input id="reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Optional" />
            </Field>

            {validation && validation.valid && (
              <p className="text-sm text-ink-soft">{validation.chargeableDays} day(s) will be charged.</p>
            )}
            {validation && !validation.valid && (
              <Banner tone="error">{validation.reason}</Banner>
            )}
            {overBalance && <Banner tone="error">Exceeds your remaining balance.</Banner>}
            {error && <Banner tone="error">{error}</Banner>}
            {submit.isSuccess && <Banner tone="success">Request submitted. You'll be notified when it's decided.</Banner>}

            <div>
              <Button type="submit" loading={submit.isPending} disabled={!!validation && !validation.valid}>
                Submit request
              </Button>
            </div>
          </form>
        )}
      </Card>

      <Card>
        <h2 className="mb-3 text-base font-semibold">My requests</h2>
        {myLeaveQ.isLoading && <Skeleton className="h-24 w-full" />}
        {myLeaveQ.data && (
          <ul className="divide-y divide-ceramic">
            {myLeaveQ.data.map((r) => {
              const type = typesQ.data?.find((t) => t.id === r.leaveTypeId)
              return (
                <li key={r.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="font-semibold">{type?.name ?? 'Leave'}</p>
                    <p className="text-xs text-ink-soft">
                      {r.startDate === r.endDate ? r.startDate : `${r.startDate} → ${r.endDate}`}
                      {r.decisionNote && ` · ${r.decisionNote}`}
                    </p>
                  </div>
                  <span className={`badge ${statusBadge[r.status]}`}>{r.status}</span>
                </li>
              )
            })}
            {myLeaveQ.data.length === 0 && <li className="py-2 text-sm text-ink-soft">No requests yet.</li>}
          </ul>
        )}
      </Card>
    </div>
  )
}
