import { useEffect, useRef, useState, type FormEvent } from 'react'
import { addDays, formatDay, longToday, today } from '../lib/dates'
import { useFeedback } from '../lib/feedback'
import type { Task } from '../lib/types'
import { useRows } from '../lib/useRows'
import { Icon } from './Icon'
import { Empty, IconButton, PageHeader, Section } from './ui'

export function Tasks() {
  const { rows, loading, insert, update, remove } = useRows<Task>('tasks', 'created_at', true)
  const { confirm } = useFeedback()
  const [title, setTitle] = useState('')
  const [due, setDue] = useState(today())
  const datePicker = useRef<HTMLInputElement>(null)

  const t = today()
  const presets = [t, addDays(t, 1), addDays(t, 7)]

  function openDatePicker() {
    const input = datePicker.current
    if (!input) return
    try {
      input.showPicker()
    } catch {
      input.focus()
      input.click()
    }
  }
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

  const taskItem = (task: Task, showDate = false) => (
    <li key={task.id} className={`item ${task.done ? 'done' : ''}`}>
      <label className="item-main">
        <input type="checkbox" className="check" checked={task.done} onChange={() => toggle(task)} />
        <span className="item-body">
          <span className="item-title">{task.title}</span>
          {showDate && <span className="item-sub">{formatDay(task.due_date)}</span>}
        </span>
      </label>
      <div className="item-actions">
        <IconButton icon="trash" label="Delete task" tone="danger" onClick={() => del(task)} />
      </div>
    </li>
  )

  // Upcoming tasks can't be completed yet, so they get a calendar icon instead of a checkbox.
  const upcomingItem = (task: Task) => (
    <li key={task.id} className="item">
      <div className="item-main">
        <span className="lead">
          <Icon name="calendar" />
        </span>
        <span className="item-body">
          <span className="item-title">{task.title}</span>
          <span className="item-sub">{formatDay(task.due_date)}</span>
        </span>
      </div>
      <div className="item-actions">
        <IconButton icon="trash" label="Delete task" tone="danger" onClick={() => del(task)} />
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
          <span className="picker">
            <button type="button" className="btn icon-only" onClick={openDatePicker} aria-label="Pick a date" title="Pick a date">
              <Icon name="calendar" />
            </button>
            <input
              ref={datePicker}
              type="date"
              min={t}
              value={due}
              onChange={(e) => e.target.value && setDue(e.target.value)}
              tabIndex={-1}
              aria-hidden
            />
          </span>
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
