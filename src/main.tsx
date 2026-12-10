import { StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { ErrorBoundary } from './components/ErrorBoundary.tsx'
import { GlobalErrorBanner } from './components/GlobalErrorBanner.tsx'
import { loadChromePrefs, localeDir } from './editor/chromePrefs.ts'
import { isShareRequest } from './editor/share.ts'
import { App, SiteViewer } from './routes.tsx'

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
    <ErrorBoundary>
      <GlobalErrorBanner />
      <Suspense fallback={<div className="h-screen bg-neutral-100 dark:bg-neutral-900" />}>
        {share ? <SiteViewer /> : <App />}
      </Suspense>
    </ErrorBoundary>
  </StrictMode>,
)
