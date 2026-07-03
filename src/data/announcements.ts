// Announcements / notice board. Any signed-in employee reads; managers write (RLS).

import { supabase } from './supabase'
import { must } from './util'
import { toAnnouncement } from './mappers'
import type { Announcement } from '../types/domain'

/** Newest first, pinned notices floated to the top. */
export async function listAnnouncements(): Promise<Announcement[]> {
  const rows = must(
    await supabase
      .from('announcements')
      .select('*')
      .order('pinned', { ascending: false })
      .order('created_at', { ascending: false }),
  )
  return rows.map(toAnnouncement)
}

export interface NewAnnouncement {
  title: string
  body: string
  pinned: boolean
  createdBy: string | null
}

export async function createAnnouncement(input: NewAnnouncement): Promise<Announcement> {
  const row = must(
    await supabase
      .from('announcements')
      .insert({
        title: input.title,
        body: input.body,
        pinned: input.pinned,
        created_by: input.createdBy,
      })
      .select('*')
      .single(),
  )
  return toAnnouncement(row)
}

export async function deleteAnnouncement(id: string): Promise<void> {
  const { error } = await supabase.from('announcements').delete().eq('id', id)
  if (error) throw new Error(error.message)
}
