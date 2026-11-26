import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { isConfigured, supabase } from './lib/supabase'
import { Auth } from './components/Auth'
import { Tasks } from './components/Tasks'
import { Ideas } from './components/Ideas'
import { Reels } from './components/Reels'
import { extractUrl } from './lib/links'
import { Skills } from './components/Skills'
import { Icon, type IconName } from './components/Icon'
import { friendlyError } from './lib/errors'
import { exportData } from './lib/export'
import { useFeedback } from './lib/feedback'

const TABS = [
  { id: 'tasks', label: 'Tasks', icon: 'tasks' },
  { id: 'ideas', label: 'Ideas', icon: 'idea' },
  { id: 'reels', label: 'Reels', icon: 'reel' },
  { id: 'skills', label: 'Learning', icon: 'target' },
] as const satisfies readonly { id: string; label: string; icon: IconName }[]
type Tab = (typeof TABS)[number]['id']

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)
  const [tab, setTab] = useState<Tab>(initialTab)
  const { toast } = useFeedback()

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setReady(true)
    })
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => localStorage.setItem('tab', tab), [tab])

  // A link shared into the app (Android share sheet or the iOS Shortcut) lands as ?url=…/?text=…
  useEffect(() => {
    if (!session) return
    const params = new URLSearchParams(location.search)
    const shared = extractUrl([params.get('url'), params.get('text'), params.get('title')].join(' '))
    if (!shared) return
    history.replaceState(null, '', '/')
    const note = params.get('note') ?? ''
    supabase
      .from('reels')
      .insert({ url: shared, note })
      .then(({ error }) => {
        setTab('reels')
        toast(error ? friendlyError(error, 'save link') : 'Saved to Reels ✓')
      })
  }, [session, toast])

  if (!isConfigured) return <Setup />
  if (!ready) return null
  if (!session) return <Auth />

  return (
    <div className="app">
      <main>
        {tab === 'tasks' && <Tasks />}
        {tab === 'ideas' && <Ideas />}
        {tab === 'reels' && <Reels />}
        {tab === 'skills' && <Skills />}
        <footer className="footer">
          <button
            className="btn ghost sm"
            onClick={() =>
              exportData().then(
                () => toast('Export downloaded ✓'),
                (error) => toast(friendlyError(error, 'export')),
              )
            }
          >
            <Icon name="download" size={16} /> Export my data
          </button>
          <button className="btn ghost sm" onClick={() => supabase.auth.signOut()}>
            <Icon name="logout" size={16} /> Sign out · {session.user.email}
          </button>
        </footer>
      </main>
      <nav className="tabs">
        <div className="tabs-inner">
          {TABS.map((t) => (
            <button key={t.id} className={tab === t.id ? 'active' : ''} onClick={() => setTab(t.id)} aria-current={tab === t.id}>
              <Icon name={t.icon} size={22} />
              {t.label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  )
}

function initialTab(): Tab {
  const requested = new URLSearchParams(location.search).get('tab') ?? localStorage.getItem('tab')
  return TABS.find((t) => t.id === requested)?.id ?? 'tasks'
}

function Setup() {
  return (
    <main className="auth-wrap">
      <div className="card auth">
        <h1>Almost there</h1>
        <p className="muted">
        Copy <code>.env.example</code> to <code>.env.local</code> and fill in your Supabase project URL and anon key, then
          restart <code>npm run dev</code>. See README.md.
        </p>
      </div>
    </main>
  )
}
