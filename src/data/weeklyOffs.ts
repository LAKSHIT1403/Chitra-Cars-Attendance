// Weekly-off rules. Changes are forward-only: adding a rule inserts a new row with
// an effective_from date; history is never rewritten (protects past percentages).

import { supabase } from './supabase'
import { must } from './util'
import { toWeeklyOffRule } from './mappers'
import type { WeeklyOffRule } from '../types/domain'

export async function listWeeklyOffRules(employeeId: string): Promise<WeeklyOffRule[]> {
  const rows = must(
    await supabase
      .from('weekly_off_rules')
      .select('*')
      .eq('employee_id', employeeId)
      .order('effective_from', { ascending: true }),
  )
  return rows.map(toWeeklyOffRule)
}

/** All rules for every employee (for the coverage grid). */
export async function listAllWeeklyOffRules(): Promise<WeeklyOffRule[]> {
  const rows = must(
    await supabase.from('weekly_off_rules').select('*').order('effective_from'),
  )
  return rows.map(toWeeklyOffRule)
}

export async function addWeeklyOffRule(
  employeeId: string,
  daysOfWeek: number[],
  effectiveFrom: string,
): Promise<WeeklyOffRule> {
  const row = must(
    await supabase
      .from('weekly_off_rules')
      .upsert(
        { employee_id: employeeId, days_of_week: daysOfWeek, effective_from: effectiveFrom },
        { onConflict: 'employee_id,effective_from' },
      )
      .select('*')
      .single(),
  )
  return toWeeklyOffRule(row)
}
