import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { FeedbackContext, type ConfirmOptions } from '../lib/feedback'

type Pending = ConfirmOptions & { resolve: (confirmed: boolean) => void }

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState<Pending | null>(null)
  const timer = useRef<number | undefined>(undefined)

  const toast = useCallback((text: string) => {
    setMessage(text)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setMessage(''), 2200)
  }, [])

  const confirm = useCallback(
    (options: ConfirmOptions) => new Promise<boolean>((resolve) => setPending({ ...options, resolve })),
    [],
  )

  const close = useCallback(
    (confirmed: boolean) => {
      pending?.resolve(confirmed)
      setPending(null)
    },
    [pending],
  )

  useEffect(() => {
    if (!pending) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [pending, close])

  const value = useMemo(() => ({ toast, confirm }), [toast, confirm])

  return (
    <FeedbackContext.Provider value={value}>
      {children}
      {message && (
        <div className="toast" role="status">
          {message}
        </div>
      )}
      {pending && (
        <div className="overlay" onClick={() => close(false)}>
          <div className="card dialog" role="alertdialog" aria-modal onClick={(e) => e.stopPropagation()}>
            <h2>{pending.title}</h2>
            {pending.message && <p>{pending.message}</p>}
            <div className="dialog-actions">
              <button className="btn" onClick={() => close(false)}>
                Cancel
              </button>
              <button className="btn danger" onClick={() => close(true)} autoFocus>
                {pending.confirmLabel ?? 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </FeedbackContext.Provider>
  )
}
