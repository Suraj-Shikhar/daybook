import { today } from './dates'
import { fetchAll } from './fetchAll'

const TABLES = ['tasks', 'ideas', 'reels', 'skills', 'skill_logs', 'skill_items']

/** Downloads everything the signed-in user has saved as one JSON file (their personal backup). */
export async function exportData(): Promise<void> {
  const entries = await Promise.all(TABLES.map(async (table) => [table, await fetchAll(table, 'created_at', true)]))
  const payload = { app: 'Daybook', exported_at: new Date().toISOString(), ...Object.fromEntries(entries) }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `daybook-export-${today()}.json`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
