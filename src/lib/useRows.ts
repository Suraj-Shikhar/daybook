import { useCallback, useEffect, useState } from 'react'
import { friendlyError } from './errors'
import { useFeedback } from './feedback'
import { fetchAll } from './fetchAll'
import { supabase } from './supabase'

type Row = { id: string }

/**
 * Loads a table and keeps it in sync: refetches on any change from another
 * device (Supabase Realtime) and whenever the app comes back to the foreground.
 * Mutations update local state immediately so the UI feels instant.
 */
export function useRows<T extends Row>(table: string, orderBy = 'created_at', ascending = false) {
  const [rows, setRows] = useState<T[]>([])
  const [loading, setLoading] = useState(true)
  const { toast } = useFeedback()

  const load = useCallback(async () => {
    try {
      setRows(await fetchAll<T>(table, orderBy, ascending))
    } catch (error) {
      console.error(table, error)
    }
    setLoading(false)
  }, [table, orderBy, ascending])

  useEffect(() => {
    load()
    const channel = supabase
      .channel(`${table}-${crypto.randomUUID()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table }, () => load())
      .subscribe()
    const onVisible = () => document.visibilityState === 'visible' && load()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      supabase.removeChannel(channel)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [load, table])

  const insert = useCallback(
    async (values: Partial<T>) => {
      const { data, error } = await supabase.from(table).insert(values as never).select().single()
      if (error) return toast(friendlyError(error))
      setRows((r) => (ascending ? [...r, data as T] : [data as T, ...r]))
    },
    [table, ascending, toast],
  )

  const update = useCallback(
    async (id: string, values: Partial<T>) => {
      setRows((r) => r.map((row) => (row.id === id ? { ...row, ...values } : row)))
      const { error } = await supabase.from(table).update(values as never).eq('id', id)
      if (error) {
        toast(friendlyError(error))
        load()
      }
    },
    [table, load, toast],
  )

  const remove = useCallback(
    async (id: string) => {
      setRows((r) => r.filter((row) => row.id !== id))
      const { error } = await supabase.from(table).delete().eq('id', id)
      if (error) {
        toast(friendlyError(error, 'delete'))
        load()
      }
    },
    [table, load, toast],
  )

  return { rows, loading, insert, update, remove }
}
