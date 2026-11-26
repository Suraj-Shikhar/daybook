import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Analytics } from '@vercel/analytics/react'
import './index.css'
import App from './App.tsx'
import { FeedbackProvider } from './components/FeedbackProvider'
import { applyAccent, getAccent } from './lib/theme'

applyAccent(getAccent())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <FeedbackProvider>
      <App />
    </FeedbackProvider>
    <Analytics />
  </StrictMode>,
)
