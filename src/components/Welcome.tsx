import { useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { Icon, type IconName } from './Icon'

const FEATURES: { icon: IconName; title: string; text: string }[] = [
  { icon: 'tasks', title: 'Tasks', text: 'Plan your day with due dates and tick things off.' },
  { icon: 'idea', title: 'Ideas', text: 'Jot down thoughts before they slip away.' },
  { icon: 'reel', title: 'Reels', text: 'Save links to watch later — share them straight into Daybook.' },
  { icon: 'target', title: 'Learning', text: 'Track skills you’re learning and see your progress.' },
  { icon: 'bell', title: 'Reminders & widgets', text: 'Get daily nudges and add a home-screen widget.' },
  { icon: 'settings', title: 'Settings', text: 'Pick light or dark mode and your favourite colour.' },
]

// Shown once per account: the flag lives in the user's auth metadata, so it follows them across devices.
export function Welcome({ user }: { user: User }) {
  const [open, setOpen] = useState(!user.user_metadata.welcomed)
  if (!open) return null

  const close = () => {
    setOpen(false)
    supabase.auth.updateUser({ data: { welcomed: true } })
  }

  return (
    <div className="overlay" onClick={close}>
      <div className="card dialog welcome" role="dialog" aria-modal aria-labelledby="welcome-title" onClick={(e) => e.stopPropagation()}>
        <h2 id="welcome-title">Welcome to Daybook 👋</h2>
        <ul>
          {FEATURES.map((f) => (
            <li key={f.title}>
              <span className="lead accent">
                <Icon name={f.icon} />
              </span>
              <div>
                <strong>{f.title}</strong>
                <p>{f.text}</p>
              </div>
            </li>
          ))}
        </ul>
        <button className="btn primary block" onClick={close} autoFocus>
          Get started
        </button>
      </div>
    </div>
  )
}
