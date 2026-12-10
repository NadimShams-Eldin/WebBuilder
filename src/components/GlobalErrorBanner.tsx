import { useEffect, useState } from 'react'
import { localeDir } from '../editor/chromePrefs.ts'
import { installGlobalErrorHandlers } from '../editor/errorCatcher.ts'
import { useEditorStore } from '../editor/store.ts'
import { useI18n } from '../editor/useI18n.ts'

/**
 * Surfaces errors that React error boundaries cannot see: event-handler errors
 * and unhandled promise rejections. Shows the same recovery actions as the
 * render boundary (retry / backup / reload) without taking the UI down.
 */
export function GlobalErrorBanner() {
  const { t, locale } = useI18n()
  const [captured, setCaptured] = useState<string | null>(null)

  useEffect(() => {
    const detach = installGlobalErrorHandlers(window, (error) => {
      setCaptured(error.message)
    })
    return detach
  }, [])

  if (!captured) return null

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
      /* a failing backup must never crash the banner itself */
    }
  }

  return (
    <div
      dir={localeDir(locale)}
      role="alert"
      className="flex flex-wrap items-center gap-2 border-b border-amber-300 bg-amber-100 px-3 py-2 text-[11px] text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200"
    >
      <span className="font-medium">{t('error.async.title')}</span>
      <span className="max-w-md truncate" dir="ltr">
        {captured}
      </span>
      <div className="ms-auto flex gap-2">
        <button type="button" className="underline" onClick={() => setCaptured(null)}>
          {t('action.retry')}
        </button>
        <button type="button" className="underline" onClick={download}>
          {t('action.downloadBackup')}
        </button>
        <button type="button" className="underline" onClick={() => window.location.reload()}>
          {t('action.reload')}
        </button>
      </div>
    </div>
  )
}
