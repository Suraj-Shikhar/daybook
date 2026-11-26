// Read-only summary for home-screen widgets. Authenticated by a per-user widget key
// sent in the x-widget-key header (created and reset from Daybook's Settings).
import { admin, cors, json, localNow, remainingTasks } from '../_shared/daybook.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const key = req.headers.get('x-widget-key')?.trim()
  if (!key) return json({ error: 'Missing widget key' }, 400)

  const { data: owner } = await admin.from('widget_tokens').select('user_id, timezone').eq('token', key).maybeSingle()
  if (!owner) return json({ error: 'Unknown widget key — create a new one in Daybook → Settings' }, 401)

  const userId = owner.user_id
  const today = localNow(owner.timezone).date

  const [remaining, open, doneToday, skills] = await Promise.all([
    remainingTasks(userId, today),
    admin
      .from('tasks')
      .select('title, due_date')
      .eq('user_id', userId)
      .eq('done', false)
      .lte('due_date', today)
      .order('due_date')
      .order('created_at')
      .limit(8),
    admin.from('tasks').select('id', { count: 'exact', head: true }).eq('user_id', userId).eq('done', true).eq('due_date', today),
    skillProgress(userId, today),
  ])

  return json({
    date: today,
    remaining,
    doneToday: doneToday.count ?? 0,
    tasks: (open.data ?? []).map((t) => ({ title: t.title, overdue: t.due_date < today })),
    skills,
  })
})

async function skillProgress(userId: string, today: string) {
  const monthStart = `${today.slice(0, 8)}01`
  const weekStart = mondayOf(today)
  const since = weekStart < monthStart ? weekStart : monthStart
  const [{ data: skills }, { data: logs }] = await Promise.all([
    admin.from('skills').select('id, name, target_hours, period').eq('user_id', userId).order('created_at'),
    admin.from('skill_logs').select('skill_id, hours, logged_on').eq('user_id', userId).gte('logged_on', since),
  ])
  return (skills ?? []).map((s) => {
    const start = s.period === 'month' ? monthStart : weekStart
    const done = (logs ?? [])
      .filter((l) => l.skill_id === s.id && l.logged_on >= start)
      .reduce((sum, l) => sum + Number(l.hours), 0)
    return { name: s.name, done: Math.round(done * 100) / 100, target: Number(s.target_hours), period: s.period }
  })
}

function mondayOf(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7))
  return d.toISOString().slice(0, 10)
}
