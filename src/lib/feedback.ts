import { createContext, useContext } from 'react'

export type ConfirmOptions = { title: string; message?: string; confirmLabel?: string }

export type Feedback = {
  /** Short confirmation message at the bottom of the screen. */
  toast: (message: string) => void
  /** Styled confirmation dialog; resolves true when the user confirms. */
  confirm: (options: ConfirmOptions) => Promise<boolean>
}

export const FeedbackContext = createContext<Feedback | null>(null)

export function useFeedback(): Feedback {
  const feedback = useContext(FeedbackContext)
  if (!feedback) throw new Error('useFeedback must be used inside <FeedbackProvider>')
  return feedback
}
