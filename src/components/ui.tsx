import type { ReactNode } from 'react'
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
