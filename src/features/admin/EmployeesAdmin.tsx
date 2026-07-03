import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createEmployee, listEmployees } from '../../data/employees'
import { seedBalances } from '../../data/leave'
import { qk } from '../../data/queryKeys'
import type { Role } from '../../types/domain'
import { Banner, Button, Card, Field, Input, PageTitle, Select, Skeleton } from '../../components/ui'

export function EmployeesAdmin() {
  const queryClient = useQueryClient()
  const employeesQuery = useQuery({ queryKey: qk.employees, queryFn: () => listEmployees(true) })

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [authUserId, setAuthUserId] = useState('')
  const [role, setRole] = useState<Role>('employee')
  const [formError, setFormError] = useState<string | null>(null)

  const addMutation = useMutation({
    mutationFn: async () => {
      const emp = await createEmployee({
        authUserId: authUserId.trim(),
        name: name.trim(),
        phone: phone.trim() || null,
        role,
      })
      // Seed this year's leave balances from each type's annual quota.
      await seedBalances(emp.id, new Date().getFullYear())
      return emp
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: qk.employees })
      setName('')
      setPhone('')
      setAuthUserId('')
      setRole('employee')
      setFormError(null)
    },
    onError: (err) => setFormError(err instanceof Error ? err.message : 'Could not add employee'),
  })

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    setFormError(null)
    addMutation.mutate()
  }

  return (
    <div className="flex flex-col gap-6">
      <PageTitle title="Employees" subtitle="Roster, roles and weekly offs" />

      <Card>
        <h2 className="mb-3 text-base font-semibold">Add an employee</h2>
        <p className="mb-4 text-xs text-ink-soft">
          Create their login in Supabase → Authentication → Users first, then paste that
          user's UID here. Attendance history is never deleted — deactivate instead.
        </p>
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={onSubmit}>
          <Field label="Name" htmlFor="name">
            <Input id="name" required value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Phone" htmlFor="phone">
            <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </Field>
          <Field label="Auth user UID" htmlFor="uid" >
            <Input id="uid" required value={authUserId} placeholder="uuid from Supabase Auth" onChange={(e) => setAuthUserId(e.target.value)} />
          </Field>
          <Field label="Role" htmlFor="role">
            <Select id="role" value={role} onChange={(e) => setRole(e.target.value as Role)}>
              <option value="employee">Employee</option>
              <option value="manager">Manager</option>
            </Select>
          </Field>
          {formError && <div className="sm:col-span-2"><Banner tone="error">{formError}</Banner></div>}
          <div className="sm:col-span-2">
            <Button type="submit" loading={addMutation.isPending}>Add employee</Button>
          </div>
        </form>
      </Card>

      <Card>
        <h2 className="mb-3 text-base font-semibold">Team</h2>
        {employeesQuery.isLoading && <Skeleton className="h-24 w-full" />}
        {employeesQuery.isError && <Banner tone="error">Could not load the roster.</Banner>}
        {employeesQuery.data && (
          <ul className="divide-y divide-ceramic">
            {employeesQuery.data.map((emp) => (
              <li key={emp.id} className="flex items-center justify-between py-3">
                <div>
                  <Link to={`/employees/${emp.id}`} className="font-semibold text-accent hover:underline">
                    {emp.name}
                  </Link>
                  <p className="text-xs text-ink-soft">
                    {emp.role === 'manager' ? 'Manager' : 'Employee'}
                    {!emp.active && ' · inactive'}
                  </p>
                </div>
                <Link to={`/employees/${emp.id}`} className="btn btn-outline text-xs">Manage</Link>
              </li>
            ))}
            {employeesQuery.data.length === 0 && <li className="py-3 text-sm text-ink-soft">No employees yet.</li>}
          </ul>
        )}
      </Card>
    </div>
  )
}
