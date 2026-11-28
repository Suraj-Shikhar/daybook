import { useState, type FormEvent } from 'react'
import { formatTimestamp } from '../lib/dates'
import { useFeedback } from '../lib/feedback'
import { extractUrl } from '../lib/links'
import type { Reel } from '../lib/types'
import { useRows } from '../lib/useRows'
import { Icon } from './Icon'
import { AddToTasks, Empty, IconButton, PageHeader } from './ui'
import { useAddTask } from '../lib/useAddTask'

// editId opens that reel's note editor straight away (used right after sharing a link in).
export function Reels({ editId }: { editId?: string }) {
  const { rows, loading, insert, update, remove } = useRows<Reel>('reels')
  const [openId, setOpenId] = useState(editId ?? null)
  const { toast, confirm } = useFeedback()
  const addTask = useAddTask()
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
            {rows.map((reel) =>
              reel.id === openId ? (
                <NoteEditor
                  key={reel.id}
                  reel={reel}
                  onSave={(value) => {
                    if (value !== reel.note) update(reel.id, { note: value })
                    setOpenId(null)
                  }}
                  onClose={() => setOpenId(null)}
                />
              ) : (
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
                    <IconButton icon="tasks" label="Add to Today" onClick={() => addTask(reelTask(reel.note, reel.url))} />
                    <IconButton icon="edit" label={reel.note ? 'Edit idea' : 'Add idea'} onClick={() => setOpenId(reel.id)} />
                    <IconButton icon="trash" label="Delete reel" tone="danger" onClick={() => del(reel)} />
                  </div>
                </li>
              ),
            )}
          </ul>
        ) : (
          <Empty icon="reel">Share a reel to Daybook, or paste its link above.</Empty>
        ))}
    </section>
  )
}

function NoteEditor({ reel, onSave, onClose }: { reel: Reel; onSave: (note: string) => void; onClose: () => void }) {
  const [value, setValue] = useState(reel.note)

  return (
    <li className="item editor">
      <span className="item-sub">{reel.url}</span>
      <textarea
        className="field"
        placeholder="What's the idea?"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        rows={Math.max(2, value.split('\n').length + 1)}
        autoFocus
      />
      <div className="row wrap">
        <AddToTasks title={reelTask(value.trim(), reel.url)} />
        <span className="spacer" />
        <button className="btn ghost sm" onClick={onClose}>
          Cancel
        </button>
        <button className="btn primary sm" onClick={() => onSave(value.trim())}>
          Save
        </button>
      </div>
    </li>
  )
}

// The idea is the task; the link goes on the details line so it stays one tap away.
const reelTask = (note: string, url: string) => (note ? `${note}\n${url}` : url)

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
