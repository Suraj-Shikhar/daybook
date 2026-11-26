import { useState, type FormEvent } from 'react'
import { formatTimestamp } from '../lib/dates'
import { useFeedback } from '../lib/feedback'
import { extractUrl } from '../lib/links'
import type { Reel } from '../lib/types'
import { useRows } from '../lib/useRows'
import { Icon } from './Icon'
import { Empty, IconButton, PageHeader } from './ui'

export function Reels() {
  const { rows, loading, insert, remove } = useRows<Reel>('reels')
  const { toast, confirm } = useFeedback()
  const [url, setUrl] = useState('')
  const [note, setNote] = useState('')

  async function add(e: FormEvent) {
    e.preventDefault()
    const link = extractUrl(url)
    if (!link) return toast('That doesn’t look like a link')
    setUrl('')
    setNote('')
    await insert({ url: link, note: note.trim() })
    toast('Saved ✓')
  }

  async function paste() {
    try {
      setUrl(await navigator.clipboard.readText())
    } catch {
      toast('Clipboard blocked — long-press the field to paste')
    }
  }

  const del = async (reel: Reel) =>
    (await confirm({ title: 'Delete saved reel?', message: reel.note || reel.url })) && remove(reel.id)

  return (
    <section className="page">
      <PageHeader title="Reels" subtitle={loading ? '' : `${rows.length} saved`} />

      <form className="card composer" onSubmit={add}>
        <div className="row">
          <input className="field grow" placeholder="Reel or video link" value={url} onChange={(e) => setUrl(e.target.value)} inputMode="url" />
          <button type="button" className="btn" onClick={paste}>
            <Icon name="clipboard" size={16} /> Paste
          </button>
        </div>
        <input className="field" placeholder="What's the idea? (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
        <div className="row end">
          <button className="btn primary" disabled={!url.trim()}>
            Save reel
          </button>
        </div>
      </form>

      {!loading &&
        (rows.length > 0 ? (
          <ul className="card list">
            {rows.map((reel) => (
              <li key={reel.id} className="item">
                <a className="item-main" href={reel.url} target="_blank" rel="noreferrer">
                  <span className="lead accent">
                    <Icon name="reel" />
                  </span>
                  <span className="item-body">
                    <span className="item-title">{reel.note || reel.url}</span>
                    <span className="item-sub">
                      {sourceName(reel.url)} · {formatTimestamp(reel.created_at)}
                    </span>
                  </span>
                </a>
                <div className="item-actions">
                  <a className="icon-btn" href={reel.url} target="_blank" rel="noreferrer" aria-label="Open" title="Open">
                    <Icon name="external" />
                  </a>
                  <IconButton icon="trash" label="Delete reel" tone="danger" onClick={() => del(reel)} />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <Empty icon="reel">Share a reel to Daybook, or paste its link above.</Empty>
        ))}
    </section>
  )
}

function sourceName(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, '')
    if (host.includes('instagram')) return 'Instagram'
    if (host.includes('youtu')) return 'YouTube'
    if (host.includes('tiktok')) return 'TikTok'
    if (host === 'x.com' || host.includes('twitter')) return 'X'
    return host
  } catch {
    return 'Link'
  }
}
