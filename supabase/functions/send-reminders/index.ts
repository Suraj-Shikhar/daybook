// Sends "N tasks left today" push notifications at each user's chosen times,
// plus a nudge for each skill with a reminder time that has no session logged that day.
// Called every 15 minutes by pg_cron. Safe to call by anyone: each slot is sent at most once per day.
// With {"test": true} and a signed-in user's token, sends a test notification to that user only.
import webpush from 'npm:web-push@3.6.7'
import { admin, cors, json, localNow, remainingTasks } from '../_shared/daybook.ts'

webpush.setVapidDetails(
  'mailto:shikharsuraj04@gmail.com',
  Deno.env.get('VAPID_PUBLIC_KEY')!,
  Deno.env.get('VAPID_PRIVATE_KEY')!,
)

// A slot fires on the first run within this many minutes after its time.
const WINDOW_MINUTES = 30

type Payload = { title: string; body: string; url: string; count?: number }

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const body = await req.json().catch(() => ({}))
  return body.test ? await sendTest(req) : json(await sendDue())
})

async function sendTest(req: Request): Promise<Response> {
  const token = req.headers.get('Authorization')?.replace('Bearer ', '') ?? ''
  const { data } = await admin.auth.getUser(token)
  if (!data.user) return json({ error: 'Not signed in' }, 401)
  const { data: settings } = await admin.from('reminder_settings').select('timezone').eq('user_id', data.user.id).maybeSingle()
  const left = await remainingTasks(data.user.id, localNow(settings?.timezone ?? 'UTC').date)
  const sent = await push(data.user.id, message(left, 'Daybook · test'))
  return json({ sent })
}

async function sendDue(): Promise<{ sent: number }> {
  const { data: rows } = await admin.from('reminder_settings').select('*').eq('enabled', true)
  let sent = 0
  for (const settings of rows ?? []) {
    const now = localNow(settings.timezone)
    for (const slot of settings.times as string[]) {
      const late = now.minutes - toMinutes(slot)
      if (late < 0 || late >= WINDOW_MINUTES) continue
      // The primary key makes this insert fail if the slot was already handled today.
      const { error } = await admin.from('reminder_sends').insert({ user_id: settings.user_id, sent_on: now.date, slot })
      if (error) continue
      const left = await remainingTasks(settings.user_id, now.date)
      if (left > 0) sent += await push(settings.user_id, message(left))
    }
  }

  const { data: skills } = await admin.from('skills').select('id, user_id, name, remind_at, timezone').not('remind_at', 'is', null)
  for (const skill of skills ?? []) {
    const now = localNow(skill.timezone)
    const late = now.minutes - toMinutes(skill.remind_at)
    if (late < 0 || late >= WINDOW_MINUTES) continue
    const { error } = await admin.from('reminder_sends').insert({ user_id: skill.user_id, sent_on: now.date, slot: `skill:${skill.id}` })
    if (error) continue
    const { count } = await admin
      .from('skill_logs')
      .select('id', { count: 'exact', head: true })
      .eq('skill_id', skill.id)
      .eq('logged_on', now.date)
    if (!count)
      sent += await push(skill.user_id, { title: 'Daybook', body: `No ${skill.name} session logged today`, url: '/?tab=skills' })
  }
  return { sent }
}

function message(left: number, title = 'Daybook'): Payload {
  const body = left === 0 ? 'All done for today ✓' : `${left} task${left === 1 ? '' : 's'} left for today`
  return { title, body, url: '/?tab=tasks', count: left }
}

/** Sends to every device the user enabled; forgets devices that unsubscribed. */
async function push(userId: string, payload: Payload): Promise<number> {
  const { data: subs } = await admin.from('push_subscriptions').select('*').eq('user_id', userId)
  let delivered = 0
  await Promise.all(
    (subs ?? []).map(async (sub) => {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          JSON.stringify(payload),
        )
        delivered++
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode
        if (status === 404 || status === 410) await admin.from('push_subscriptions').delete().eq('id', sub.id)
        else console.error('push failed', status, error)
      }
    }),
  )
  return delivered
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}
