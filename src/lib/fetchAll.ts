import { supabase } from './supabase'

// Supabase returns at most 1000 rows per request, so read tables in pages.
const PAGE = 1000

export async function fetchAll<T>(table: string, orderBy = 'created_at', ascending = false): Promise<T[]> {
  const rows: T[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .order(orderBy, { ascending })
      .order('id')
      .range(from, from + PAGE - 1)
    if (error) throw error
    rows.push(...(data as T[]))
    if (data.length < PAGE) return rows
  }
}
