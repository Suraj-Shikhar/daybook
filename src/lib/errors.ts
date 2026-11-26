type DbError = { message: string; code?: string }

/** Turns Supabase/network errors into messages a person can act on. */
export function friendlyError(error: DbError, action = 'save'): string {
  console.error(error)
  // Postgres "read_only_sql_transaction": Supabase switches a full free-plan database to read-only.
  if (error.code === '25006' || /read-only/i.test(error.message))
    return `Couldn't ${action} — storage is full. Your existing data is safe.`
  if (/failed to fetch|network|load failed/i.test(error.message))
    return `Couldn't ${action} — you seem to be offline. Try again when connected.`
  if (/jwt|session|not authenticated/i.test(error.message))
    return `Couldn't ${action} — please sign out and sign in again.`
  return `Couldn't ${action}: ${error.message}`
}
