import { Component, type ErrorInfo, type ReactNode } from 'react'
import { localeDir } from '../editor/chromePrefs.ts'
import { useEditorStore } from '../editor/store.ts'
import { useI18n } from '../editor/useI18n.ts'

type FallbackProps = { error: Error; onReset: () => void }

function ErrorFallback({ error, onReset }: FallbackProps) {
  const { t, locale } = useI18n()

  const download = () => {
    try {
      const json = useEditorStore.getState().exportProjectJson()
      const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
      const link = document.createElement('a')
      link.href = url
      link.download = 'qitma-backup.json'
      link.click()
      URL.revokeObjectURL(url)
    } catch {
      /* a failing backup must never crash the boundary itself */
    }
  }

  const buttonClass =
    'rounded-md border border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100 dark:border-neutral-600 dark:text-neutral-200 dark:hover:bg-neutral-800'

  return (
    <div
      dir={localeDir(locale)}
      className="flex min-h-screen items-center justify-center bg-neutral-50 p-6 text-neutral-900 dark:bg-neutral-950 dark:text-neutral-100"
    >
      <div className="w-full max-w-lg rounded-xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
        <h1 className="mb-2 text-sm font-semibold">{t('error.boundary.title')}</h1>
        <p className="mb-4 text-xs text-neutral-600 dark:text-neutral-400">
          {t('error.boundary.body')}
        </p>
        <pre
          dir="ltr"
          className="mb-4 max-h-32 overflow-auto rounded-md bg-neutral-100 p-2 text-[11px] text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"
        >
          {error.message}
        </pre>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={buttonClass} onClick={onReset}>
            {t('action.retry')}
          </button>
          <button type="button" className={buttonClass} onClick={download}>
            {t('action.downloadBackup')}
          </button>
          <button
            type="button"
            className="rounded-md bg-neutral-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
            onClick={() => window.location.reload()}
          >
            {t('action.reload')}
          </button>
        </div>
      </div>
    </div>
  )
}

type BoundaryProps = { children: ReactNode }
type BoundaryState = { error: Error | null }

export class ErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): BoundaryState {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // Log only the message and the component stack: never the project contents.
    console.error('qitma render error:', error.message, info.componentStack)
  }

  render(): ReactNode {
    const { error } = this.state
    if (!error) return this.props.children
    return <ErrorFallback error={error} onReset={() => this.setState({ error: null })} />
  }
}
