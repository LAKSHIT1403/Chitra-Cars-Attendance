import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../auth/auth-context'
import { listEmployees } from '../../data/employees'
import { decideLeave, listLeaveTypes, listPendingLeaveRequests } from '../../data/leave'
import { qk } from '../../data/queryKeys'
import type { LeaveRequest } from '../../types/domain'
import { Banner, Button, Card, EmptyState, Input, PageTitle, Skeleton } from '../../components/ui'

function ApprovalRow({
  request,
  employeeName,
  typeName,
  deciderId,
}: {
  request: LeaveRequest
  employeeName: string
  typeName: string
  deciderId: string
}) {
  const queryClient = useQueryClient()
  const [note, setNote] = useState('')

  const decide = useMutation({
    mutationFn: (decision: 'approved' | 'declined') =>
      decideLeave(request.id, decision, deciderId, note.trim() || null),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['leave'] })
      void queryClient.invalidateQueries({ queryKey: ['balances'] })
      void queryClient.invalidateQueries({ queryKey: ['records'] })
      void queryClient.invalidateQueries({ queryKey: ['audit'] })
    },
  })

  return (
    <li className="flex flex-col gap-3 py-4">
      <div>
        <p className="font-semibold">{employeeName}</p>
        <p className="text-sm text-ink-soft">
          {typeName} · {request.startDate === request.endDate ? request.startDate : `${request.startDate} → ${request.endDate}`}
        </p>
        {request.reason && <p className="mt-1 text-sm">{request.reason}</p>}
      </div>
      <Input placeholder="Decision note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
      {decide.isError && <Banner tone="error">{(decide.error as Error).message}</Banner>}
      <div className="flex gap-2">
        <Button loading={decide.isPending} onClick={() => decide.mutate('approved')}>Approve</Button>
        <Button variant="danger" loading={decide.isPending} onClick={() => decide.mutate('declined')}>Decline</Button>
      </div>
    </li>
  )
}

export function LeaveApprovals() {
  const { employee } = useAuth()
  const pendingQ = useQuery({ queryKey: qk.pendingLeave, queryFn: listPendingLeaveRequests })
  const employeesQ = useQuery({ queryKey: qk.employees, queryFn: () => listEmployees(true) })
  const typesQ = useQuery({ queryKey: qk.leaveTypes, queryFn: listLeaveTypes })

  const nameOf = (id: string) => employeesQ.data?.find((e) => e.id === id)?.name ?? 'Employee'
  const typeOf = (id: string) => typesQ.data?.find((t) => t.id === id)?.name ?? 'Leave'

  return (
    <div className="flex flex-col gap-5">
      <PageTitle title="Leave approvals" subtitle="Pending requests" />
      <Card>
        {pendingQ.isLoading && <Skeleton className="h-24 w-full" />}
        {pendingQ.isError && <Banner tone="error">Could not load requests.</Banner>}
        {pendingQ.data && pendingQ.data.length === 0 && <EmptyState>No pending requests. All caught up.</EmptyState>}
        {pendingQ.data && pendingQ.data.length > 0 && (
          <ul className="divide-y divide-ceramic">
            {pendingQ.data.map((r) => (
              <ApprovalRow
                key={r.id}
                request={r}
                employeeName={nameOf(r.employeeId)}
                typeName={typeOf(r.leaveTypeId)}
                deciderId={employee!.id}
              />
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}
