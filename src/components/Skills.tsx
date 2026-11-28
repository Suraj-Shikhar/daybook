import { useState, type FormEvent } from 'react'
import { formatDay, formatTime, periodStart, today } from '../lib/dates'
import { useFeedback } from '../lib/feedback'
import { enablePushOnThisDevice, isPushEnabledOnThisDevice, pushSupported } from '../lib/push'
import { extractUrl } from '../lib/links'
import type { Skill, SkillItem, SkillLog } from '../lib/types'
import { useRows } from '../lib/useRows'
import { Icon } from './Icon'
import { Empty, IconButton, PageHeader } from './ui'

type Rows<T extends { id: string }> = ReturnType<typeof useRows<T>>

export function Skills() {
  const skills = useRows<Skill>('skills', 'created_at', true)
  const logs = useRows<SkillLog>('skill_logs')
  const items = useRows<SkillItem>('skill_items', 'created_at', true)
  const { confirm } = useFeedback()
  const [adding, setAdding] = useState(false)

  const weekStart = periodStart('week')
  const weekHours = logs.rows.filter((l) => l.logged_on >= weekStart).reduce((sum, l) => sum + Number(l.hours), 0)

  return (
    <section className="page">
      <PageHeader
        title="Learning"
        subtitle={skills.loading ? '' : `${fmt(weekHours)} h logged this week`}
        action={
          !adding &&
          skills.rows.length > 0 && (
            <button className="btn sm" onClick={() => setAdding(true)}>
              <Icon name="plus" size={16} /> New skill
            </button>
          )
        }
      />

      {adding && (
        <SkillForm
          submitLabel="Add skill"
          onSubmit={(s) => skills.insert(s).then(() => setAdding(false))}
          onCancel={() => setAdding(false)}
        />
      )}

      {skills.rows.map((skill) => (
        <SkillCard
          key={skill.id}
          skill={skill}
          logs={logs}
          items={items}
          onUpdate={(values) => skills.update(skill.id, values)}
          onDelete={async () =>
            (await confirm({ title: `Delete “${skill.name}”?`, message: 'Its sessions, notes and content will be deleted too.' })) &&
            skills.remove(skill.id)
          }
        />
      ))}
      {!skills.loading && skills.rows.length === 0 && !adding && (
        <Empty
          icon="target"
          action={
            <button className="btn primary lg" onClick={() => setAdding(true)}>
              <Icon name="plus" size={20} /> Add your first skill
            </button>
          }
        >
          Add a skill with a weekly or monthly hours target.
        </Empty>
      )}
    </section>
  )
}

function SkillForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial?: Skill
  submitLabel: string
  onSubmit: (s: Partial<Skill>) => void
  onCancel: () => void
}) {
  const { toast } = useFeedback()
  const [name, setName] = useState(initial?.name ?? '')
  const [hours, setHours] = useState(String(initial?.target_hours ?? 5))
  const [period, setPeriod] = useState<Skill['period']>(initial?.period ?? 'week')
  const [remindAt, setRemindAt] = useState(initial?.remind_at ?? '')
  const valid = name.trim() && Number(hours) > 0

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!valid) return
    onSubmit({
      name: name.trim(),
      target_hours: Number(hours),
      period,
      remind_at: remindAt || null,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    })
    // A reminder needs notifications on somewhere; ask on this device if it has none.
    if (remindAt && pushSupported() && !(await isPushEnabledOnThisDevice()))
      await enablePushOnThisDevice().catch((error: Error) => toast(error.message))
  }

  return (
    <form className="card composer" onSubmit={submit}>
      <input className="field" placeholder="Skill, e.g. System design" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
      <div className="row wrap">
        <span className="muted">Target</span>
        <input className="field" type="number" min="0.5" step="0.5" value={hours} onChange={(e) => setHours(e.target.value)} aria-label="Target hours" />
        <span className="muted">hours per</span>
        <select className="field" value={period} onChange={(e) => setPeriod(e.target.value as Skill['period'])}>
          <option value="week">week</option>
          <option value="month">month</option>
        </select>
      </div>
      <div className="row wrap">
        <span className="muted">Remind me at</span>
        <input className="field" type="time" value={remindAt} onChange={(e) => setRemindAt(e.target.value)} aria-label="Reminder time" />
        {remindAt ? (
          <button type="button" className="btn ghost sm" onClick={() => setRemindAt('')}>
            No reminder
          </button>
        ) : (
          <span className="muted small">optional · only if no session that day</span>
        )}
      </div>
      <div className="row end">
        <button type="button" className="btn ghost" onClick={onCancel}>
          Cancel
        </button>
        <button className="btn primary" disabled={!valid}>
          {submitLabel}
        </button>
      </div>
    </form>
  )
}

function SkillCard({
  skill,
  logs,
  items,
  onUpdate,
  onDelete,
}: {
  skill: Skill
  logs: Rows<SkillLog>
  items: Rows<SkillItem>
  onUpdate: (values: Partial<Skill>) => void
  onDelete: () => void
}) {
  const { toast, confirm } = useFeedback()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const [logging, setLogging] = useState(false)
  const [itemText, setItemText] = useState('')

  const start = periodStart(skill.period)
  const skillLogs = logs.rows.filter((l) => l.skill_id === skill.id)
  const done = skillLogs.filter((l) => l.logged_on >= start).reduce((sum, l) => sum + Number(l.hours), 0)
  const total = skillLogs.reduce((sum, l) => sum + Number(l.hours), 0)
  const target = Number(skill.target_hours)
  const pct = Math.min(100, (done / target) * 100)
  const skillItems = items.rows.filter((i) => i.skill_id === skill.id)

  async function log(hours: number, note: string) {
    setLogging(false)
    await logs.insert({ skill_id: skill.id, hours, note, logged_on: today() })
    toast(`Logged ${fmt(hours)} h ✓`)
  }

  function addItem(e: FormEvent) {
    e.preventDefault()
    const value = itemText.trim()
    if (!value) return
    const url = extractUrl(value) ?? ''
    const text = value.replace(url, '').trim() || url
    setItemText('')
    items.insert({ skill_id: skill.id, text, url })
  }

  if (editing)
    return (
      <SkillForm
        initial={skill}
        submitLabel="Save"
        onSubmit={(values) => {
          onUpdate(values)
          setEditing(false)
        }}
        onCancel={() => setEditing(false)}
      />
    )

  return (
    <article className="card skill">
      <div className="skill-head">
        <span className="lead accent">
          <Icon name="target" />
        </span>
        <span className="item-body">
          <span className="item-title strong">{skill.name}</span>
          <span className="item-sub">
            {fmt(done)} / {fmt(target)} h this {skill.period} · {Math.round(pct)}%
            {skill.remind_at && ` · 🔔 ${skill.remind_at}`}
          </span>
        </span>
        <div className="item-actions">
          <IconButton icon="edit" label="Edit skill" onClick={() => setEditing(true)} />
          <IconButton icon="trash" label="Delete skill" tone="danger" onClick={onDelete} />
        </div>
      </div>

      <div className="progress" role="progressbar" aria-valuenow={done} aria-valuemax={target}>
        <div style={{ width: `${pct}%` }} className={pct >= 100 ? 'complete' : ''} />
      </div>

      {logging ? (
        <LogSessionForm onSave={log} onCancel={() => setLogging(false)} />
      ) : (
        <div className="row">
          <button className="btn sm" onClick={() => setLogging(true)}>
            <Icon name="plus" size={16} /> Log session
          </button>
          <span className="spacer" />
          <button className="btn ghost sm" onClick={() => setOpen(!open)} aria-expanded={open}>
            {open ? 'Hide details' : `Details · ${skillItems.length} topics · ${skillLogs.length} sessions`}
            <Icon name={open ? 'chevronUp' : 'chevronDown'} size={16} />
          </button>
        </div>
      )}

      {open && (
        <div className="details">
          <h3 className="section-label">Content to learn</h3>
          {skillItems.length > 0 && (
            <ul className="list flush">
              {skillItems.map((item) => (
                <li key={item.id} className={`item ${item.done ? 'done' : ''}`}>
                  <label className="item-main">
                    <input type="checkbox" className="check" checked={item.done} onChange={() => items.update(item.id, { done: !item.done })} />
                    <span className="item-body">
                      <span className="item-title">{item.text}</span>
                    </span>
                  </label>
                  <div className="item-actions">
                    {item.url && (
                      <a className="icon-btn" href={item.url} target="_blank" rel="noreferrer" aria-label="Open link" title="Open link">
                        <Icon name="external" />
                      </a>
                    )}
                    <IconButton
                      icon="trash"
                      label="Delete topic"
                      tone="danger"
                      onClick={async () => (await confirm({ title: 'Delete topic?', message: item.text })) && items.remove(item.id)}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
          <form className="row" onSubmit={addItem}>
            <input className="field grow" placeholder="Add a topic or link (course, docs, video)…" value={itemText} onChange={(e) => setItemText(e.target.value)} />
            <button className="btn icon-only" disabled={!itemText.trim()} aria-label="Add topic">
              <Icon name="plus" />
            </button>
          </form>

          <h3 className="section-label">Sessions · {fmt(total)} h all time</h3>
          {skillLogs.length > 0 ? (
            <ul className="list flush">
              {skillLogs.slice(0, 10).map((l) => (
                <li key={l.id} className="item">
                  <div className="item-main">
                    <span className="lead">
                      <Icon name="clock" />
                    </span>
                    <span className="item-body">
                      <span className="item-title">
                        {formatDay(l.logged_on)} · {formatTime(l.created_at)} · {fmt(Number(l.hours))} h
                      </span>
                      {l.note && <span className="item-sub">{l.note}</span>}
                    </span>
                  </div>
                  <div className="item-actions">
                    <IconButton
                      icon="trash"
                      label="Delete session"
                      tone="danger"
                      onClick={async () =>
                        (await confirm({ title: 'Delete session?', message: `${formatDay(l.logged_on)} · ${fmt(Number(l.hours))} h` })) &&
                        logs.remove(l.id)
                      }
                    />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted small">No sessions logged yet.</p>
          )}
        </div>
      )}
    </article>
  )
}

const PRESETS = [0.5, 1, 1.5, 2]

function LogSessionForm({ onSave, onCancel }: { onSave: (hours: number, note: string) => void; onCancel: () => void }) {
  const [hours, setHours] = useState('1')
  const [note, setNote] = useState('')
  const valid = Number(hours) > 0

  return (
    <form
      className="inset"
      onSubmit={(e) => {
        e.preventDefault()
        if (valid) onSave(Number(hours), note.trim())
      }}
    >
      <div className="row wrap">
        {PRESETS.map((h) => (
          <button type="button" key={h} className={`chip ${Number(hours) === h ? 'active' : ''}`} onClick={() => setHours(String(h))}>
            {h < 1 ? `${h * 60}m` : `${h}h`}
          </button>
        ))}
        <input className="field" type="number" min="0.25" step="0.25" value={hours} onChange={(e) => setHours(e.target.value)} aria-label="Hours" />
        <span className="muted">hrs</span>
      </div>
      <textarea className="field" placeholder="What did you cover? (optional)" rows={3} value={note} onChange={(e) => setNote(e.target.value)} autoFocus />
      <div className="row end">
        <button type="button" className="btn ghost sm" onClick={onCancel}>
          Cancel
        </button>
        <button className="btn primary sm" disabled={!valid}>
          Save session
        </button>
      </div>
    </form>
  )
}

const fmt = (n: number) => String(Math.round(n * 100) / 100)
