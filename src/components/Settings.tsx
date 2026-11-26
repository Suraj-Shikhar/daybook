import { useEffect, useState, type CSSProperties } from 'react'
import { friendlyError } from '../lib/errors'
import { exportData } from '../lib/export'
import { useFeedback } from '../lib/feedback'
import {
  disablePushOnThisDevice,
  enablePushOnThisDevice,
  isAppleMobile,
  isInstalled,
  isPushEnabledOnThisDevice,
  pushSupported,
  sendTestReminder,
} from '../lib/push'
import { supabase } from '../lib/supabase'
import { ACCENTS, getAccent, getTheme, setAccent, setTheme, type Accent, type Theme } from '../lib/theme'
import { Icon } from './Icon'
import { IconButton, PageHeader, Section } from './ui'

const timezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone

export function Settings({ email }: { email: string }) {
  const { toast } = useFeedback()

  return (
    <section className="page">
      <PageHeader title="Settings" subtitle={email} />
      <Appearance />
      <Reminders />
      <WidgetSetup />
      <Section label="Data & account">
        <ul className="card list">
          <li className="item">
            <button
              className="item-main"
              onClick={() =>
                exportData().then(
                  () => toast('Export downloaded ✓'),
                  (error) => toast(friendlyError(error, 'export')),
                )
              }
            >
              <span className="lead">
                <Icon name="download" />
              </span>
              <span className="item-body">
                <span className="item-title">Export my data</span>
                <span className="item-sub">Download everything as a file — your personal backup</span>
              </span>
            </button>
          </li>
          <li className="item">
            <button className="item-main" onClick={() => supabase.auth.signOut()}>
              <span className="lead">
                <Icon name="logout" />
              </span>
              <span className="item-body">
                <span className="item-title">Sign out</span>
              </span>
            </button>
          </li>
        </ul>
      </Section>
      <p className="muted small center">
        <a href="/privacy.html">Privacy policy</a>
      </p>
    </section>
  )
}

const THEMES: { id: Theme; label: string }[] = [
  { id: 'system', label: 'System' },
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
]

function Appearance() {
  const [theme, setThemeState] = useState<Theme>(getTheme)
  const [accent, setAccentState] = useState<Accent>(getAccent)

  return (
    <Section label="Appearance">
      <div className="card composer">
        <div className="segmented" role="radiogroup" aria-label="Theme">
          {THEMES.map((t) => (
            <button
              key={t.id}
              role="radio"
              aria-checked={theme === t.id}
              className={theme === t.id ? 'active' : ''}
              onClick={() => {
                setTheme(t.id)
                setThemeState(t.id)
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="swatches" role="radiogroup" aria-label="Accent colour">
          {(Object.keys(ACCENTS) as Accent[]).map((a) => (
            <button
              key={a}
              role="radio"
              aria-checked={accent === a}
              aria-label={a}
              title={a[0].toUpperCase() + a.slice(1)}
              className="swatch"
              style={{ '--swatch': ACCENTS[a] } as CSSProperties}
              onClick={() => {
                setAccent(a)
                setAccentState(a)
              }}
            />
          ))}
        </div>
        <p className="muted small">System follows your device’s light or dark setting. Saved on this device.</p>
      </div>
    </Section>
  )
}

function Reminders() {
  const { toast } = useFeedback()
  const [loading, setLoading] = useState(true)
  const [enabled, setEnabled] = useState(false)
  const [times, setTimes] = useState<string[]>(['09:00', '20:00'])
  const [deviceOn, setDeviceOn] = useState(false)
  const [busy, setBusy] = useState(false)

  const supported = pushSupported()
  const needsInstall = isAppleMobile() && !isInstalled()

  useEffect(() => {
    Promise.all([supabase.from('reminder_settings').select('*').maybeSingle(), isPushEnabledOnThisDevice()]).then(
      ([{ data }, onHere]) => {
        if (data) {
          setEnabled(data.enabled)
          setTimes(data.times)
        }
        setDeviceOn(onHere)
        setLoading(false)
      },
    )
  }, [])

  async function save() {
    setBusy(true)
    try {
      const cleaned = [...new Set(times.filter(Boolean))].sort()
      const { error } = await supabase
        .from('reminder_settings')
        .upsert({ enabled, times: cleaned, timezone: timezone(), updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
      if (error) throw error
      setTimes(cleaned)
      if (enabled && supported && !needsInstall && !deviceOn) {
        await enablePushOnThisDevice()
        setDeviceOn(true)
      }
      toast(enabled ? 'Reminders on ✓' : 'Reminders off')
    } catch (error) {
      toast(error instanceof Error ? error.message : friendlyError(error as { message: string }))
    }
    setBusy(false)
  }

  async function toggleDevice() {
    setBusy(true)
    try {
      if (deviceOn) {
        await disablePushOnThisDevice()
        setDeviceOn(false)
        toast('Notifications off on this device')
      } else {
        await enablePushOnThisDevice()
        setDeviceOn(true)
        toast('Notifications on for this device ✓')
      }
    } catch (error) {
      toast(error instanceof Error ? error.message : friendlyError(error as { message: string }))
    }
    setBusy(false)
  }

  async function test() {
    setBusy(true)
    try {
      const sent = await sendTestReminder()
      toast(sent ? 'Test reminder sent ✓' : 'No device has notifications on yet')
    } catch (error) {
      toast(friendlyError(error as { message: string }, 'send test'))
    }
    setBusy(false)
  }

  if (loading) return null

  return (
    <Section label="Reminders">
      <div className="card composer">
        <label className="row toggle-row">
          <span className="lead accent">
            <Icon name="bell" />
          </span>
          <span className="item-body">
            <span className="item-title">Daily task reminders</span>
            <span className="item-sub">A notification with how many tasks are left for today</span>
          </span>
          <input type="checkbox" className="switch" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
        </label>

        {enabled && (
          <div className="stack">
            {times.map((time, i) => (
              <div className="row" key={i}>
                <input
                  className="field grow"
                  type="time"
                  value={time}
                  onChange={(e) => setTimes(times.map((t, j) => (j === i ? e.target.value : t)))}
                  aria-label={`Reminder time ${i + 1}`}
                />
                {times.length > 1 && (
                  <IconButton icon="trash" label="Remove time" tone="danger" onClick={() => setTimes(times.filter((_, j) => j !== i))} />
                )}
              </div>
            ))}
            {times.length < 4 && (
              <div>
                <button className="btn ghost sm" onClick={() => setTimes([...times, '13:00'])}>
                  <Icon name="plus" size={16} /> Add time
                </button>
              </div>
            )}
          </div>
        )}

        {!supported ? (
          <p className="note-box">This browser can’t receive notifications. Try Chrome, Edge, Safari or Firefox.</p>
        ) : needsInstall ? (
          <p className="note-box">
            On iPhone and iPad, notifications only work from the installed app: open Daybook in Safari → Share → <b>Add to Home
            Screen</b>, then turn reminders on from there.
          </p>
        ) : (
          <div className="row wrap device-row">
            <span className={`status ${deviceOn ? 'on' : ''}`}>
              {deviceOn ? 'Notifications on for this device' : 'Notifications off on this device'}
            </span>
            <span className="spacer" />
            <button className="btn ghost sm" disabled={busy} onClick={toggleDevice}>
              {deviceOn ? 'Turn off here' : 'Turn on here'}
            </button>
          </div>
        )}

        <div className="row end">
          {deviceOn && (
            <button className="btn sm" disabled={busy} onClick={test}>
              Send test
            </button>
          )}
          <button className="btn primary sm" disabled={busy} onClick={save}>
            Save
          </button>
        </div>
      </div>
    </Section>
  )
}

function WidgetSetup() {
  const { toast, confirm } = useFeedback()
  const [loading, setLoading] = useState(true)
  const [key, setKey] = useState<string | null>(null)

  useEffect(() => {
    supabase
      .from('widget_tokens')
      .select('token')
      .maybeSingle()
      .then(({ data }) => {
        setKey(data?.token ?? null)
        setLoading(false)
      })
  }, [])

  async function create() {
    const { data, error } = await supabase.from('widget_tokens').insert({ timezone: timezone() }).select('token').single()
    if (error) return toast(friendlyError(error, 'create key'))
    setKey(data.token)
  }

  async function reset() {
    const ok = await confirm({
      title: 'Reset widget key?',
      message: 'Widgets using the old key will stop updating until you paste the new one.',
      confirmLabel: 'Reset',
    })
    if (!ok) return
    const { error } = await supabase.from('widget_tokens').delete().not('token', 'is', null)
    if (error) return toast(friendlyError(error, 'reset key'))
    await create()
    toast('New widget key created ✓')
  }

  const copyKey = () => copy(key ?? '').then(() => toast('Widget key copied ✓'), () => toast('Couldn’t copy — select and copy it manually'))
  const copyScript = () =>
    copy(fetch('/scriptable/daybook-widget.js').then((r) => r.text())).then(
      () => toast('Widget script copied ✓'),
      () => toast('Couldn’t copy — open the script link instead'),
    )

  if (loading) return null

  return (
    <Section label="Home-screen widget">
      <div className="card composer">
        <div className="row toggle-row">
          <span className="lead accent">
            <Icon name="widget" />
          </span>
          <span className="item-body">
            <span className="item-title">Tasks left & skill progress on your Home Screen</span>
            <span className="item-sub">iPhone & iPad via the free Scriptable app — also shows on a Mac desktop (macOS 14+)</span>
          </span>
        </div>

        {key ? (
          <div className="row">
            <input className="field grow mono" readOnly value={key} aria-label="Widget key" onFocus={(e) => e.target.select()} />
            <button className="btn" onClick={copyKey}>
              <Icon name="copy" size={16} /> Copy key
            </button>
          </div>
        ) : (
          <div>
            <button className="btn primary sm" onClick={create}>
              Create widget key
            </button>
          </div>
        )}

        <ol className="steps">
          <li>
            Install <b>Scriptable</b> (free) from the App Store.
          </li>
          <li>
            <button className="btn sm" onClick={copyScript}>
              <Icon name="copy" size={16} /> Copy widget script
            </button>{' '}
            → in Scriptable tap <b>+</b>, paste, name it <b>Daybook</b>.
          </li>
          <li>
            Long-press your Home Screen → <b>+</b> → Scriptable → add a widget. Long-press it → <b>Edit Widget</b> → Script:{' '}
            <b>Daybook</b>, Parameter: paste your <b>widget key</b>.
          </li>
          <li className="muted">
            Mac: right-click the desktop → Edit Widgets → pick the Scriptable widget from your iPhone.
          </li>
        </ol>

        {key && (
          <div className="row end">
            <button className="btn ghost sm" onClick={reset}>
              Reset key
            </button>
          </div>
        )}
        <p className="muted small">Keep your widget key private — anyone with it can see your task list.</p>
      </div>
    </Section>
  )
}

/** Copies text, or the result of a promise, keeping Safari's user-gesture requirement happy. */
async function copy(value: string | Promise<string>): Promise<void> {
  if (typeof value !== 'string' && 'ClipboardItem' in window) {
    const blob = value.then((text) => new Blob([text], { type: 'text/plain' }))
    return navigator.clipboard.write([new ClipboardItem({ 'text/plain': blob })])
  }
  return navigator.clipboard.writeText(await value)
}
