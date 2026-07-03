import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../auth/auth-context'
import { listMySales, logSale, deleteSale, getLeaderboard } from '../../data/sales'
import { qk } from '../../data/queryKeys'
import { todayIso, parseIso, monthName } from '../../lib/dates'
import { Banner, Button, Card, Field, Input, PageTitle, Skeleton } from '../../components/ui'

function formatAmount(n: number | null): string {
  if (n == null) return ''
  return `₹${n.toLocaleString('en-IN')}`
}

export function SalesView() {
  const { employee } = useAuth()
  const employeeId = employee!.id
  const queryClient = useQueryClient()
  const today = todayIso()
  const { year, month } = parseIso(today)

  const mineQ = useQuery({ queryKey: qk.mySales(employeeId), queryFn: () => listMySales(employeeId) })
  const boardQ = useQuery({ queryKey: qk.leaderboard(year, month), queryFn: () => getLeaderboard(year, month) })

  const [vehicleModel, setVehicleModel] = useState('')
  const [customerName, setCustomerName] = useState('')
  const [amount, setAmount] = useState('')
  const [saleDate, setSaleDate] = useState(today)
  const [error, setError] = useState<string | null>(null)

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: qk.mySales(employeeId) })
    void queryClient.invalidateQueries({ queryKey: qk.leaderboard(year, month) })
  }

  const log = useMutation({
    mutationFn: () =>
      logSale({
        employeeId,
        saleDate,
        vehicleModel: vehicleModel.trim(),
        customerName: customerName.trim() || null,
        amount: amount.trim() === '' ? null : Number(amount),
      }),
    onSuccess: () => {
      invalidate()
      setVehicleModel('')
      setCustomerName('')
      setAmount('')
      setError(null)
    },
    onError: (err) => setError(err instanceof Error ? err.message : 'Could not log sale'),
  })

  const remove = useMutation({ mutationFn: (id: string) => deleteSale(id), onSuccess: invalidate })

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!vehicleModel.trim()) {
      setError('Vehicle model is required.')
      return
    }
    log.mutate()
  }

  return (
    <div className="flex flex-col gap-6">
      <PageTitle title="Sales" subtitle={`${monthName(month)} leaderboard & your sales`} />

      <Card>
        <h2 className="mb-3 text-base font-semibold">Log a sale</h2>
        <form className="flex flex-col gap-3" onSubmit={onSubmit}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Vehicle model" htmlFor="vm">
              <Input id="vm" value={vehicleModel} onChange={(e) => setVehicleModel(e.target.value)} placeholder="Nexon EV" />
            </Field>
            <Field label="Customer (optional)" htmlFor="cn">
              <Input id="cn" value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Name" />
            </Field>
            <Field label="Amount ₹ (optional)" htmlFor="amt">
              <Input id="amt" type="number" min={0} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="1500000" />
            </Field>
            <Field label="Sale date" htmlFor="sd">
              <Input id="sd" type="date" max={today} value={saleDate} onChange={(e) => setSaleDate(e.target.value)} />
            </Field>
          </div>
          {error && <Banner tone="error">{error}</Banner>}
          {log.isSuccess && <Banner tone="success">Sale logged. 🚗</Banner>}
          <div><Button type="submit" loading={log.isPending}>Log sale</Button></div>
        </form>
      </Card>

      <Card>
        <h2 className="mb-3 text-base font-semibold">{monthName(month)} leaderboard</h2>
        {boardQ.isLoading && <Skeleton className="h-32 w-full" />}
        {boardQ.data && (
          <ul className="flex flex-col gap-1">
            {boardQ.data.map((r) => {
              const isMe = r.employeeId === employeeId
              return (
                <li
                  key={r.employeeId}
                  className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm ${
                    isMe ? 'bg-mint font-semibold text-brand' : 'bg-neutral-cool'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className="w-6 text-ink-soft">#{r.rank}</span>
                    <span>{r.name}{isMe && ' (you)'}</span>
                  </span>
                  <span>{r.salesCount} {r.salesCount === 1 ? 'car' : 'cars'}</span>
                </li>
              )
            })}
          </ul>
        )}
      </Card>

      <Card>
        <h2 className="mb-3 text-base font-semibold">My sales</h2>
        {mineQ.isLoading && <Skeleton className="h-24 w-full" />}
        {mineQ.data && (
          <ul className="divide-y divide-ceramic">
            {mineQ.data.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <div>
                  <p className="font-semibold">{s.vehicleModel}</p>
                  <p className="text-xs text-ink-soft">
                    {s.saleDate}
                    {s.customerName && ` · ${s.customerName}`}
                    {s.amount != null && ` · ${formatAmount(s.amount)}`}
                  </p>
                </div>
                <Button variant="ghost" onClick={() => remove.mutate(s.id)} loading={remove.isPending}>
                  Remove
                </Button>
              </li>
            ))}
            {mineQ.data.length === 0 && <li className="py-2 text-sm text-ink-soft">No sales logged yet.</li>}
          </ul>
        )}
      </Card>
    </div>
  )
}
