import { formatDay, today } from './dates'
import { friendlyError } from './errors'
import { useFeedback } from './feedback'
import { supabase } from './supabase'

/** Creates a task from anywhere in the app. */
export function useAddTask() {
  const { toast } = useFeedback()
  return async (title: string, date = today()) => {
    const { error } = await supabase.from('tasks').insert({ title, due_date: date })
    toast(error ? friendlyError(error) : `Added to ${formatDay(date)} ✓`)
  }
}
