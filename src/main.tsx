import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { ErrorBoundary } from './components/ErrorBoundary.tsx'
import { loadChromePrefs, localeDir } from './editor/chromePrefs.ts'
import { isShareRequest } from './editor/share.ts'
import { SiteViewer } from './view/SiteViewer.tsx'

const share = isShareRequest(
  typeof window === 'undefined' ? '' : window.location.search,
  typeof window === 'undefined' ? '' : window.location.hash,
)

// Apply the document language before the first paint so RTL/LTR never flashes.
if (typeof document !== 'undefined') {
  const { locale } = loadChromePrefs()
  const root = document.documentElement
  root.lang = locale
  root.dir = localeDir(locale)
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>{share ? <SiteViewer /> : <App />}</ErrorBoundary>
  </StrictMode>,
)
