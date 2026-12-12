import { selectActivePage, useEditorStore } from '../editor/store.ts'
import { findNode } from '../editor/tree.ts'
import { useI18n } from '../editor/useI18n.ts'
import { LeftPanelBody } from './LeftPanelBody'
import { LeftPanelTabs } from './LeftPanelTabs'

/** The left rail: node header, tab bar, and the active tab's editor. */
export function LeftPanel() {
  const { t } = useI18n()
  const selectedId = useEditorStore((s) => s.selectedId)
  const width = useEditorStore((s) => s.panelWidths.left)
  const tab = useEditorStore((s) => s.leftTab)
  const setTab = useEditorStore((s) => s.setLeftTab)
  const page = useEditorStore(selectActivePage)
  const node = page && selectedId ? findNode(page.root, selectedId) : null

  return (
    <aside
      style={{ width }}
      className="q-panel flex h-full shrink-0 flex-col border-r border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900"
    >
      <div className="border-b border-neutral-200 p-3 dark:border-neutral-800">
        <p className="text-sm font-semibold text-neutral-700 dark:text-neutral-200">
          {t('panel.props')}
        </p>
        {node ? (
          <p className="mt-1 truncate text-xs text-neutral-500 dark:text-neutral-400">
            {node.name} · {t(`block.${node.type}`)}
          </p>
        ) : null}
      </div>

      {!node || !page ? (
        <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">{t('panel.empty')}</p>
        </div>
      ) : (
        <>
          <LeftPanelTabs tab={tab} setTab={setTab} />
          <LeftPanelBody node={node} page={page} tab={tab} />
        </>
      )}
    </aside>
  )
}
