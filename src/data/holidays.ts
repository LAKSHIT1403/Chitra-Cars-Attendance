// Dealership holiday calendar. Everyone reads; managers manage (RLS enforced).

import { supabase } from './supabase'
import { must } from './util'
import { toHoliday } from './mappers'
import type { Holiday } from '../types/domain'

export async function listHolidays(): Promise<Holiday[]> {
  const rows = must(await supabase.from('holidays').select('*').order('date'))
  return rows.map(toHoliday)
}

export async function listHolidaysInRange(start: string, end: string): Promise<Holiday[]> {
  const rows = must(
    await supabase.from('holidays').select('*').gte('date', start).lte('date', end).order('date'),
  )
  return rows.map(toHoliday)
}

export async function addHoliday(date: string, name: string): Promise<Holiday> {
  const row = must(
    await supabase.from('holidays').insert({ date, name }).select('*').single(),
  )
  return toHoliday(row)
}

export async function removeHoliday(id: string): Promise<void> {
  const { error } = await supabase.from('holidays').delete().eq('id', id)
  if (error) throw new Error(error.message)
}
