import { useState } from 'react'
import { useEditorStore } from '../editor/store.ts'
import type { NodeType } from '../editor/types.ts'
import { useI18n } from '../editor/useI18n.ts'
import { Icon } from './ToolbarIconButton'

const WRAP_TYPES: Array<{ type: NodeType; labelKey: string }> = [
  { type: 'container', labelKey: 'action.wrapContainer' },
  { type: 'flex', labelKey: 'action.wrapFlex' },
  { type: 'grid', labelKey: 'action.wrapGrid' },
]

/** The wrap button and the container type it offers. Self-contained so the
 *  toolbar only renders <WrapTypeMenu />. */
export function WrapTypeMenu({ rtl }: { rtl: boolean }) {
  const { t } = useI18n()
  const wrapSelected = useEditorStore((s) => s.wrapSelected)
  const [wrapOpen, setWrapOpen] = useState(false)

  return (
    <div className="relative">
      <button
        type="button"
        className="flex h-6 w-6 items-center justify-center rounded text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
        title={t('action.wrap')}
        aria-label={t('action.wrap')}
        aria-expanded={wrapOpen}
        onClick={() => setWrapOpen((value) => !value)}
      >
        <Icon>
          <rect x="2.5" y="2.5" width="11" height="11" rx="1.5" strokeDasharray="2 2" />
          <rect x="5" y="5" width="6" height="6" rx="1" />
        </Icon>
      </button>
      {wrapOpen ? (
        <div
          className="absolute top-full z-10 mt-1 min-w-28 overflow-hidden rounded-md border border-neutral-200 bg-white py-0.5 shadow-md dark:border-neutral-700 dark:bg-neutral-900"
          style={rtl ? { right: 0 } : { left: 0 }}
        >
          {WRAP_TYPES.map((option) => (
            <button
              key={option.type}
              type="button"
              className="flex w-full items-center px-3 py-1.5 text-start text-xs text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-800"
              onClick={() => {
                setWrapOpen(false)
                wrapSelected(option.type)
              }}
            >
              {t(option.labelKey)}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
