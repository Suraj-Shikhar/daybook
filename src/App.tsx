import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { isConfigured, supabase } from './lib/supabase'
import { Auth } from './components/Auth'
import { Tasks } from './components/Tasks'
import { Ideas } from './components/Ideas'
import { Reels } from './components/Reels'
import { extractUrl } from './lib/links'
import { Skills } from './components/Skills'
import { Settings } from './components/Settings'
import { Welcome } from './components/Welcome'
import { Icon, type IconName } from './components/Icon'
import { friendlyError } from './lib/errors'
import { useFeedback } from './lib/feedback'

const TABS = [
  { id: 'tasks', label: 'Tasks', icon: 'tasks' },
  { id: 'ideas', label: 'Ideas', icon: 'idea' },
  { id: 'reels', label: 'Reels', icon: 'reel' },
  { id: 'skills', label: 'Learning', icon: 'target' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
] as const satisfies readonly { id: string; label: string; icon: IconName }[]
type Tab = (typeof TABS)[number]['id']

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)
  const [tab, setTab] = useState<Tab>(initialTab)
  const [sharedReel, setSharedReel] = useState<string>()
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
    const sharedText = [params.get('title'), params.get('text')].filter(Boolean).join('\n').trim()
    const shared = extractUrl([params.get('url'), sharedText].join(' '))
    if (!shared && !sharedText) return
    history.replaceState(null, '', '/')
    // Plain text with no link becomes an idea.
    if (!shared) {
      supabase
        .from('ideas')
        .insert({ text: sharedText })
        .then(({ error }) => {
          setTab('ideas')
          toast(error ? friendlyError(error, 'save idea') : 'Saved to Ideas ✓')
        })
      return
    }
    const note = params.get('note') ?? ''
    supabase
      .from('reels')
      .insert({ url: shared, note })
      .select('id')
      .single()
      .then(({ data, error }) => {
        setTab('reels')
        // No note came with the share, so open the editor to jot down the idea.
        if (!note) setSharedReel(data?.id)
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
        {tab === 'reels' && <Reels key={sharedReel} editId={sharedReel} />}
        {tab === 'skills' && <Skills />}
        {tab === 'settings' && <Settings email={session.user.email ?? ''} />}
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
      <Welcome user={session.user} />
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
