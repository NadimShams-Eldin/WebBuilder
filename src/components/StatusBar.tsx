import { estimateProjectBytes, STORAGE_WARN_BYTES } from '../editor/persist.ts'
import { useMemo } from 'react'
import { selectActivePage, useEditorStore } from '../editor/store.ts'
import { findNode } from '../editor/tree.ts'
import { useI18n } from '../editor/useI18n.ts'
import { deviceWidths } from '../editor/viewport.ts'
import { useDesignStore } from '../editor/designStore.ts'

export function StatusBar() {
  const { t } = useI18n()
  const selectedId = useEditorStore((s) => s.selectedId)
  const device = useEditorStore((s) => s.device)
  const design = useDesignStore((s) => s.design)
  const zoom = useEditorStore((s) => s.zoom)
  const lastSaveError = useEditorStore((s) => s.lastSaveError)
  const setRightTab = useEditorStore((s) => s.setRightTab)
  const exportProjectJson = useEditorStore((s) => s.exportProjectJson)
  const page = useEditorStore(selectActivePage)
  const project = useEditorStore((s) => s.project)
  const activePageId = useEditorStore((s) => s.activePageId)
  const projectBytes = useMemo(
    () => estimateProjectBytes({ project, activePageId }),
    [project, activePageId],
  )
  const nearQuota = projectBytes >= STORAGE_WARN_BYTES
  const node = page && selectedId ? findNode(page.root, selectedId) : null
  const activeWorkspaceId = useEditorStore((s) => s.activeWorkspaceId)
  const timelineOpen = useEditorStore((s) => s.timelineOpen)
  const playhead = useEditorStore((s) => s.playhead)
  const workspaceNameKey =
    activeWorkspaceId === 'custom' ? 'workspace.custom' : `workspace.${activeWorkspaceId}`

  return (
    <div className="flex items-center gap-3 border-t border-neutral-200 bg-white px-3 py-1 text-[11px] text-neutral-500 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400">
      {nearQuota && !lastSaveError ? (
        <span className="flex items-center gap-2 rounded bg-amber-50 px-2 py-0.5 font-medium text-amber-800 dark:bg-amber-950 dark:text-amber-300">
          {t('error.save.nearQuota')}
          <button
            type="button"
            className="rounded border border-amber-300 px-1.5 py-0.5 text-[10px] font-medium hover:bg-amber-100 dark:border-amber-700 dark:hover:bg-amber-900"
            onClick={() => setRightTab('assets')}
          >
            {t('action.openAssets')}
          </button>
        </span>
      ) : null}
      {lastSaveError ? (
        <span
          role="status"
          className="flex items-center gap-2 rounded bg-red-50 px-2 py-0.5 font-medium text-red-700 dark:bg-red-950 dark:text-red-300"
        >
          {lastSaveError === 'quota'
            ? t('error.save.quota')
            : lastSaveError === 'unavailable'
              ? t('error.save.unavailable')
              : t('error.save.unknown')}
          <button
            type="button"
            className="rounded border border-red-300 px-1.5 py-0.5 text-[10px] font-medium hover:bg-red-100 dark:border-red-800 dark:hover:bg-red-900"
            onClick={() => {
              const blob = new Blob([exportProjectJson()], { type: 'application/json' })
              const url = URL.createObjectURL(blob)
              const link = document.createElement('a')
              link.href = url
              link.download = 'qitma-project.json'
              link.click()
              URL.revokeObjectURL(url)
            }}
          >
            {t('action.exportNow')}
          </button>
        </span>
      ) : null}
      <span className="font-medium text-neutral-600 dark:text-neutral-300">
        {t('status.ready')}
      </span>
      <span className="text-neutral-300 dark:text-neutral-600">|</span>
      <span className="truncate">
        {t('status.selected')}:{' '}
        {node
          ? `${node.name} · ${t(`block.${node.type}`)}${node.componentId ? ` · ${t('comp.linked')}` : ''}`
          : t('status.noSelection')}
      </span>
      <div className="ms-auto flex items-center gap-3">
        {timelineOpen ? (
          <span>
            {t('tl.title')}: {playhead.toFixed(2)}
            {t('tl.seconds')}
          </span>
        ) : null}
        <span className="rounded bg-neutral-100 px-1.5 py-0.5 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
          {t(workspaceNameKey)}
        </span>
        <span>
          {t('status.page')}: {page?.name ?? '—'}
        </span>
        <span>
          {t('status.device')}: {t(`device.${device}`)} {deviceWidths(design)[device]}px
        </span>
        <span>
          {t('status.zoom')}: {Math.round(zoom * 100)}%
        </span>
      </div>
    </div>
  )
}
