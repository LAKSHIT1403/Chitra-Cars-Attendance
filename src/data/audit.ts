// Corrections log. Append-only, manager-readable (RLS). Written by DB triggers on
// attendance corrections and leave decisions — never by app code.

import { supabase } from './supabase'
import { must } from './util'
import { toAuditEntry } from './mappers'
import type { AuditEntry } from '../types/domain'

export async function listAuditEntries(limit = 200): Promise<AuditEntry[]> {
  const rows = must(
    await supabase
      .from('audit_log')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit),
  )
  return rows.map(toAuditEntry)
}
