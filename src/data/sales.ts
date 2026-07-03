// Sales log + monthly leaderboard. Employees read/log only their OWN sales (RLS);
// the cross-team leaderboard comes from a SECURITY DEFINER RPC that returns
// aggregate counts only, never another person's raw rows.

import { supabase } from './supabase'
import { must } from './util'
import { toSalesEntry } from './mappers'
import type { LeaderboardRow, SalesEntry } from '../types/domain'

export async function listMySales(employeeId: string): Promise<SalesEntry[]> {
  const rows = must(
    await supabase
      .from('sales_entries')
      .select('*')
      .eq('employee_id', employeeId)
      .order('sale_date', { ascending: false }),
  )
  return rows.map(toSalesEntry)
}

export interface NewSale {
  employeeId: string
  saleDate: string
  vehicleModel: string
  customerName: string | null
  amount: number | null
}

export async function logSale(input: NewSale): Promise<SalesEntry> {
  const row = must(
    await supabase
      .from('sales_entries')
      .insert({
        employee_id: input.employeeId,
        sale_date: input.saleDate,
        vehicle_model: input.vehicleModel,
        customer_name: input.customerName,
        amount: input.amount,
      })
      .select('*')
      .single(),
  )
  return toSalesEntry(row)
}

export async function deleteSale(id: string): Promise<void> {
  const { error } = await supabase.from('sales_entries').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

/** Monthly leaderboard across the whole active team (via the aggregate RPC). */
export async function getLeaderboard(year: number, month: number): Promise<LeaderboardRow[]> {
  const rows = must(await supabase.rpc('sales_leaderboard', { p_year: year, p_month: month }))
  return rows.map((r) => ({
    employeeId: r.employee_id,
    name: r.name,
    salesCount: Number(r.sales_count),
    totalAmount: Number(r.total_amount),
    rank: Number(r.rank),
  }))
}
