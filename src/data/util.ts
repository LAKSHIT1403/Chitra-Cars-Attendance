// Shared helpers for the data layer. Every repository funnels Supabase responses
// through `must`, so callers get either data or a thrown Error (React Query turns
// that into an error state). Postgres RAISE messages (e.g. the geofence rejection)
// arrive as error.message and surface straight to the UI.

export interface SupabaseResult<T> {
  data: T
  error: { message: string } | null
}

export function must<T>(res: SupabaseResult<T>): NonNullable<T> {
  if (res.error) throw new Error(res.error.message)
  if (res.data == null) throw new Error('No data returned from Supabase')
  return res.data as NonNullable<T>
}
