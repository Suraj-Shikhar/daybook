import { useEffect, useRef, useState, type FormEvent } from 'react'
import { formatTimestamp } from '../lib/dates'
import { useFeedback } from '../lib/feedback'
import type { Idea } from '../lib/types'
import { useRows } from '../lib/useRows'
import { Icon } from './Icon'
import { AddToTasks, Empty, IconButton, PageHeader } from './ui'
import { useAddTask } from '../lib/useAddTask'

export function Ideas() {
  const { rows, loading, insert, update, remove } = useRows<Idea>('ideas')
  const { confirm } = useFeedback()
  const addTask = useAddTask()
  const [text, setText] = useState('')
  const [openId, setOpenId] = useState<string | null>(null)
  const composer = useRef<HTMLTextAreaElement>(null)

  // The "New idea" home-screen shortcut opens /?tab=ideas&new — go straight to typing.
  useEffect(() => {
    const params = new URLSearchParams(location.search)
    if (!params.has('new')) return
    history.replaceState(null, '', '/')
    composer.current?.focus()
  }, [])

  async function add(e: Pick<FormEvent, 'preventDefault'>) {
    e.preventDefault()
    const value = text.trim()
    if (!value) return
    setText('')
    await insert({ text: value })
  }

  async function del(idea: Idea) {
    if (!(await confirm({ title: 'Delete idea?', message: idea.text.split('\n')[0] }))) return
    remove(idea.id)
    setOpenId(null)
  }

  return (
    <section className="page">
      <PageHeader title="Ideas" subtitle={loading ? '' : `${rows.length} saved`} />

      <form className="card composer" onSubmit={add}>
        <textarea
          ref={composer}
          className="field"
          placeholder="Capture an idea…"
          rows={2}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && (e.metaKey || e.ctrlKey) && add(e)}
        />
        <div className="row end">
          <button className="btn primary" disabled={!text.trim()}>
            Save idea
          </button>
        </div>
      </form>

      {!loading &&
        (rows.length > 0 ? (
          <ul className="card list">
            {rows.map((idea) =>
              idea.id === openId ? (
                <IdeaEditor
                  key={idea.id}
                  idea={idea}
                  onSave={(value) => {
                    update(idea.id, { text: value })
                    setOpenId(null)
                  }}
                  onDelete={() => del(idea)}
                  onClose={() => setOpenId(null)}
                />
              ) : (
                <li key={idea.id} className="item">
                  <button className="item-main" onClick={() => setOpenId(idea.id)}>
                    <span className="lead">
                      <Icon name="idea" />
                    </span>
                    <span className="item-body">
                      <span className="item-title multiline">{idea.text}</span>
                      <span className="item-sub">{formatTimestamp(idea.created_at)}</span>
                    </span>
                  </button>
                  <div className="item-actions">
                    <IconButton icon="tasks" label="Add to Today" onClick={() => addTask(idea.text)} />
                    <IconButton icon="edit" label="Open idea" onClick={() => setOpenId(idea.id)} />
                  </div>
                </li>
              ),
            )}
          </ul>
        ) : (
          <Empty icon="idea">No ideas yet. Capture the next one above.</Empty>
        ))}
    </section>
  )
}

function IdeaEditor({
  idea,
  onSave,
  onDelete,
  onClose,
}: {
  idea: Idea
  onSave: (text: string) => void
  onDelete: () => void
  onClose: () => void
}) {
  const [value, setValue] = useState(idea.text)
  const trimmed = value.trim()

  return (
    <li className="item editor">
      <textarea
        className="field"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        rows={Math.max(3, value.split('\n').length + 1)}
        autoFocus
      />
      <div className="row wrap">
        <button className="btn primary sm" disabled={!trimmed} onClick={() => (trimmed === idea.text ? onClose() : onSave(trimmed))}>
          Save
        </button>
        <AddToTasks title={trimmed} />
        <span className="spacer" />
        <IconButton icon="trash" label="Delete idea" tone="danger" onClick={onDelete} />
        <button className="btn ghost sm" onClick={onClose}>
          Close
        </button>
      </div>
    </li>
  )
}
