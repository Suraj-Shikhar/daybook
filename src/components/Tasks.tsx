import { useEffect, useState, type FormEvent } from 'react'
import { addDays, formatDay, longToday, today } from '../lib/dates'
import { useFeedback } from '../lib/feedback'
import type { Task } from '../lib/types'
import { useRows } from '../lib/useRows'
import { Icon } from './Icon'
import { DatePicker, Empty, IconButton, PageHeader, Section } from './ui'

export function Tasks() {
  const { rows, loading, insert, update, remove } = useRows<Task>('tasks', 'created_at', true)
  const { confirm } = useFeedback()
  const [title, setTitle] = useState('')
  const [due, setDue] = useState(today())
  const [openId, setOpenId] = useState<string | null>(null)

  const t = today()
  const presets = [t, addDays(t, 1), addDays(t, 7)]

  const overdue = rows.filter((r) => !r.done && r.due_date < t)
  const todays = rows.filter((r) => r.due_date === t).sort((a, b) => Number(a.done) - Number(b.done))
  const upcoming = rows.filter((r) => !r.done && r.due_date > t).sort((a, b) => a.due_date.localeCompare(b.due_date))
  const remaining = overdue.length + todays.filter((r) => !r.done).length

  // Show the remaining count on the installed app's icon where supported.
  useEffect(() => {
    if (loading || !('setAppBadge' in navigator)) return
    ;(remaining ? navigator.setAppBadge(remaining) : navigator.clearAppBadge()).catch(() => {})
  }, [remaining, loading])

  async function add(e: FormEvent) {
    e.preventDefault()
    const value = title.trim()
    if (!value) return
    setTitle('')
    await insert({ title: value, due_date: due })
  }

  // Completing an overdue task moves it to today so it stays visible, struck through.
  const toggle = (task: Task) =>
    update(task.id, task.done || task.due_date >= t ? { done: !task.done } : { done: true, due_date: t })

  const del = async (task: Task) =>
    (await confirm({ title: 'Delete task?', message: task.title })) && remove(task.id)

  const editor = (task: Task) => (
    <TaskEditor
      key={task.id}
      task={task}
      onSave={(values) => {
        update(task.id, values)
        setOpenId(null)
      }}
      onDelete={() => del(task)}
      onClose={() => setOpenId(null)}
    />
  )

  // The first line is the task; any further lines show underneath as details.
  const body = (task: Task, sub?: string) => {
    const [first, ...rest] = task.title.split('\n')
    const details = rest.join('\n').trim()
    return (
      <span className="item-body">
        <span className="item-title">{first}</span>
        {details && <span className="item-sub">{details}</span>}
        {sub && <span className="item-sub">{sub}</span>}
      </span>
    )
  }

  const taskItem = (task: Task, showDate = false) =>
    task.id === openId ? editor(task) : (
    <li key={task.id} className={`item ${task.done ? 'done' : ''}`}>
      <label className="item-main">
        <input type="checkbox" className="check" checked={task.done} onChange={() => toggle(task)} />
        {body(task, showDate ? formatDay(task.due_date) : undefined)}
      </label>
      <div className="item-actions">
        <IconButton icon="edit" label="Open task" onClick={() => setOpenId(task.id)} />
      </div>
    </li>
  )

  // Upcoming tasks can't be completed yet, so they get a calendar icon instead of a checkbox.
  const upcomingItem = (task: Task) =>
    task.id === openId ? editor(task) : (
    <li key={task.id} className="item">
      <div className="item-main">
        <span className="lead">
          <Icon name="calendar" />
        </span>
        {body(task, formatDay(task.due_date))}
      </div>
      <div className="item-actions">
        <IconButton icon="edit" label="Open task" onClick={() => setOpenId(task.id)} />
      </div>
    </li>
  )

  const status = loading ? '' : remaining ? ` · ${remaining} left` : ' · All done ✓'

  return (
    <section className="page">
      <PageHeader title="Today" subtitle={longToday() + status} />

      <form className="card composer" onSubmit={add}>
        <div className="row">
          <input className="field grow" placeholder="Add a task…" value={title} onChange={(e) => setTitle(e.target.value)} />
          <select className="field" value={due} onChange={(e) => setDue(e.target.value)} aria-label="Due">
            <option value={t}>Today</option>
            <option value={addDays(t, 1)}>Tomorrow</option>
            <option value={addDays(t, 7)}>Next week</option>
            {!presets.includes(due) && <option value={due}>{formatDay(due)}</option>}
          </select>
          <DatePicker value={due} onChange={setDue} />
          <button className="btn primary icon-only" disabled={!title.trim()} aria-label="Add task">
            <Icon name="plus" />
          </button>
        </div>
      </form>

      {overdue.length > 0 && (
        <Section label="Overdue" tone="danger">
          <ul className="card list">{overdue.map((task) => taskItem(task, true))}</ul>
        </Section>
      )}

      {!loading && (
        <Section label="Today">
          {todays.length > 0 ? (
            <ul className="card list">{todays.map((task) => taskItem(task))}</ul>
          ) : (
            <Empty icon="tasks">Nothing planned for today.</Empty>
          )}
        </Section>
      )}

      {upcoming.length > 0 && (
        <Section label="Upcoming">
          <ul className="card list">{upcoming.map(upcomingItem)}</ul>
        </Section>
      )}
    </section>
  )
}

function TaskEditor({
  task,
  onSave,
  onDelete,
  onClose,
}: {
  task: Task
  onSave: (values: Partial<Task>) => void
  onDelete: () => void
  onClose: () => void
}) {
  const [value, setValue] = useState(task.title)
  const [due, setDue] = useState(task.due_date)
  const trimmed = value.trim()
  const changed = trimmed !== task.title || due !== task.due_date

  return (
    <li className="item editor">
      <textarea
        className="field"
        placeholder="Task, then details on the next lines"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        rows={Math.max(3, value.split('\n').length + 1)}
        autoFocus
      />
      <div className="row wrap">
        <button className="btn primary sm" disabled={!trimmed} onClick={() => (changed ? onSave({ title: trimmed, due_date: due }) : onClose())}>
          Save
        </button>
        <span className="muted small">{formatDay(due)}</span>
        <DatePicker value={due} onChange={setDue} small />
        <span className="spacer" />
        <IconButton icon="trash" label="Delete task" tone="danger" onClick={onDelete} />
        <button className="btn ghost sm" onClick={onClose}>
          Close
        </button>
      </div>
    </li>
  )
}
