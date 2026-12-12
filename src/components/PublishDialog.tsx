import { useEffect, useId, useRef, useState } from 'react'
import { localeDir } from '../editor/chromePrefs.ts'
import { loadPublishedSites, removePublishedSite } from '../editor/share.ts'
import { useEditorStore } from '../editor/store.ts'
import { useI18n } from '../editor/useI18n.ts'
import { useDialogFocus } from './useDialogFocus.ts'
import { useProjectIO } from './useProjectIO.ts'
import { PublishLinks } from './PublishLinks.tsx'
import { PublishedSites } from './PublishedSites.tsx'

async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value)
    return true
  } catch {
    return false
  }
}

/** The publish dialog: actions first, then the ready links block and the
 *  browser's published-site history. Both blocks are their own components so
 *  this file keeps the shell and the state. */
export function PublishDialog() {
  const { t } = useI18n()
  const open = useEditorStore((s) => s.publishOpen)
  const setOpen = useEditorStore((s) => s.setPublishOpen)
  const lastPublish = useEditorStore((s) => s.lastPublish)
  const lastInsertError = useEditorStore((s) => s.lastInsertError)
  const locale = useEditorStore((s) => s.locale)
  const io = useProjectIO()
  const titleId = useId()
  const dialogRef = useRef<HTMLDivElement>(null)
  const [copied, setCopied] = useState<{ id: string; kind: 'share' | 'local' } | null>(null)
  const [catalogTick, setCatalogTick] = useState(0)
  const sites = catalogTick >= 0 ? loadPublishedSites() : []
  const publishId = lastPublish?.siteId ?? ''
  const copiedKind = copied?.id === publishId ? copied.kind : null

  useDialogFocus(dialogRef, open)

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, setOpen])

  if (!open) return null

  const hrefs = lastPublish?.hrefs
  const onCopy = async (kind: 'share' | 'local', value: string) => {
    const ok = await copyText(value)
    if (ok) setCopied({ id: publishId, kind })
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/40 p-4 backdrop-blur-sm"
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) setOpen(false)
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        dir={localeDir(locale)}
        className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-2xl dark:border-neutral-700 dark:bg-neutral-900"
      >
        <header className="flex items-center justify-between border-b border-neutral-200 px-4 py-3 dark:border-neutral-700">
          <h2 id={titleId} className="text-sm font-semibold">
            {t('publish.title')}
          </h2>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-md px-2 py-1 text-xs text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            {t('shortcut.close')}
          </button>
        </header>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 text-sm">
          <p className="text-neutral-600 dark:text-neutral-300">{t('publish.intro')}</p>
          {lastInsertError ? <p className="text-xs text-red-600">{lastInsertError}</p> : null}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
              onClick={() => void io.publishSite()}
            >
              {t('publish.action')}
            </button>
            <button
              type="button"
              className="rounded-md border border-neutral-300 px-3 py-1.5 text-xs font-medium hover:bg-neutral-50 dark:border-neutral-600 dark:hover:bg-neutral-800"
              onClick={() => void io.exportSite()}
            >
              {t('project.exportSite')}
            </button>
          </div>
          {hrefs ? <PublishLinks hrefs={hrefs} copiedKind={copiedKind} onCopy={onCopy} /> : null}
          {sites.length > 0 ? (
            <PublishedSites
              sites={sites}
              onUnpublish={(siteId) => {
                removePublishedSite(siteId)
                setCatalogTick((n) => n + 1)
              }}
            />
          ) : null}
        </div>
      </div>
    </div>
  )
}
