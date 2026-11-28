import { useRef, useState, type ReactNode } from 'react'
import { formatDay, today } from '../lib/dates'
import { useAddTask } from '../lib/useAddTask'
import { Icon, type IconName } from './Icon'

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: ReactNode; action?: ReactNode }) {
  return (
    <header className="page-head">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="subtitle">{subtitle}</p>}
      </div>
      {action}
    </header>
  )
}

export function Section({ label, tone, children }: { label: string; tone?: 'danger'; children: ReactNode }) {
  return (
    <div className="section">
      <h2 className={`section-label ${tone ?? ''}`}>{label}</h2>
      {children}
    </div>
  )
}

export function IconButton({
  icon,
  label,
  onClick,
  tone,
}: {
  icon: IconName
  label: string
  onClick: () => void
  tone?: 'danger'
}) {
  return (
    <button type="button" className={`icon-btn ${tone ?? ''}`} aria-label={label} title={label} onClick={onClick}>
      <Icon name={icon} />
    </button>
  )
}

export function Empty({ icon, children, action }: { icon: IconName; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="card empty">
      <Icon name={icon} size={22} />
      <p>{children}</p>
      {action}
    </div>
  )
}

/** Calendar button that opens the native date picker. */
export function DatePicker({ value, onChange, small }: { value: string; onChange: (date: string) => void; small?: boolean }) {
  const input = useRef<HTMLInputElement>(null)

  function open() {
    if (!input.current) return
    try {
      input.current.showPicker()
    } catch {
      input.current.focus()
      input.current.click()
    }
  }

  return (
    <span className="picker">
      <button type="button" className={`btn icon-only ${small ? 'sm' : ''}`} onClick={open} aria-label="Pick a date" title="Pick a date">
        <Icon name="calendar" size={small ? 16 : 20} />
      </button>
      <input
        ref={input}
        type="date"
        min={today()}
        value={value}
        onChange={(e) => e.target.value && onChange(e.target.value)}
        tabIndex={-1}
        aria-hidden
      />
    </span>
  )
}

/** "Add to Today" button plus a calendar to pick another day first. */
export function AddToTasks({ title }: { title: string }) {
  const addTask = useAddTask()
  const [date, setDate] = useState(today())

  return (
    <>
      <button type="button" className="btn sm" disabled={!title} onClick={() => addTask(title, date)}>
        <Icon name="tasks" size={16} /> Add to {formatDay(date)}
      </button>
      <DatePicker value={date} onChange={setDate} small />
    </>
  )
}
