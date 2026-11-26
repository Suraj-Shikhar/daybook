export type Theme = 'system' | 'light' | 'dark'

const KEY = 'theme'

// index.html applies the saved theme before first paint; this keeps it in sync afterwards.
export function getTheme(): Theme {
  const saved = localStorage.getItem(KEY)
  return saved === 'light' || saved === 'dark' ? saved : 'system'
}

export function setTheme(theme: Theme): void {
  const root = document.documentElement
  if (theme === 'system') {
    localStorage.removeItem(KEY)
    delete root.dataset.theme
  } else {
    localStorage.setItem(KEY, theme)
    root.dataset.theme = theme
  }
}

export const ACCENTS = {
  orange: '#e8590c',
  blue: '#2f6bff',
  green: '#1f9d55',
  purple: '#7c3aed',
  pink: '#db2777',
  teal: '#0d9488',
} as const
export type Accent = keyof typeof ACCENTS

export function getAccent(): Accent {
  const saved = localStorage.getItem('accent')
  return saved && saved in ACCENTS ? (saved as Accent) : 'orange'
}

export function setAccent(accent: Accent): void {
  localStorage.setItem('accent', accent)
  document.documentElement.dataset.accent = accent
}
