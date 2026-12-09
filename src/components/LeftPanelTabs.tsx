import type { LeftTab } from '../editor/layoutPrefs.ts'
import { useI18n } from '../editor/useI18n.ts'

const TABS: { id: LeftTab; labelKey: string }[] = [
  { id: 'content', labelKey: 'tabs.content' },
  { id: 'style', labelKey: 'tabs.style' },
  { id: 'animation', labelKey: 'tabs.animation' },
  { id: 'interactions', labelKey: 'tabs.interactions' },
  { id: 'design', labelKey: 'design.tokens' },
]

/** The four tabs of the left panel. */
export function LeftPanelTabs({ tab, setTab }: { tab: LeftTab; setTab: (tab: LeftTab) => void }) {
  const { t } = useI18n()
  const tabClass = (active: boolean) =>
    active
      ? 'flex-1 rounded-md bg-neutral-100 px-3 py-1.5 font-medium text-neutral-900 dark:bg-neutral-800 dark:text-neutral-100'
      : 'flex-1 rounded-md px-3 py-1.5 text-neutral-500 hover:bg-neutral-50 dark:text-neutral-400 dark:hover:bg-neutral-800'

  return (
    <div className="flex gap-1 border-b border-neutral-200 p-2 text-sm dark:border-neutral-800">
      {TABS.map((entry) => (
        <button
          key={entry.id}
          type="button"
          onClick={() => setTab(entry.id)}
          className={tabClass(tab === entry.id)}
        >
          {t(entry.labelKey)}
        </button>
      ))}
    </div>
  )
}
