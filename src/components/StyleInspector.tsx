import { useMemo, useState } from 'react'
import { applyFieldWrite } from '../editor/designChips.ts'
import { useDesignStore } from '../editor/designStore.ts'
import { filterStyleFields, styleBadges } from '../editor/styleInspector.ts'
import type { Node, NodeStyle } from '../editor/types.ts'
import { useI18n } from '../editor/useI18n.ts'
import { joinLength, splitLength, STYLE_GROUPS, type StyleField } from './propertyFields.ts'
import { StyleGroupList } from './StyleGroupList.tsx'

const DEFAULT_OPEN: Record<string, boolean> = {
  layout: true,
  dimensions: true,
  spacing: true,
  typography: false,
  colors: false,
  borders: false,
  effects: false,
}

export function StyleInspector({
  node,
  onChange,
}: {
  node: Node
  onChange: (style: NodeStyle) => void
}) {
  const { t } = useI18n()
  const design = useDesignStore((s) => s.design)
  const [query, setQuery] = useState('')
  const [usedOnly, setUsedOnly] = useState(false)
  const [openState, setOpenState] = useState<Record<string, boolean>>(DEFAULT_OPEN)
  const searching = query.trim() !== ''

  const sections = useMemo(
    () =>
      STYLE_GROUPS.map((group) => ({
        group,
        fields: filterStyleFields(group.fields, node, {
          query,
          usedOnly,
          labelOf: (field) => t(field.labelKey),
        }),
      })).filter((section) => section.fields.length > 0),
    [node, query, usedOnly, t],
  )

  const badges = styleBadges(node)

  /** The value to store for a write: the unit default, then the smart snap. */
  const setStyle = (field: StyleField, raw: string) => {
    let value = raw
    if (field.unit && raw !== '' && splitLength(raw).unit === '') {
      value = joinLength(raw, 'px')
    }
    value = applyFieldWrite(design, field, value)
    onChange({ [field.prop]: value === '' ? undefined : value })
  }

  const segClass = (active: boolean) =>
    active
      ? 'flex-1 rounded bg-neutral-100 px-2 py-1 text-[11px] font-medium text-neutral-900 dark:bg-neutral-800 dark:text-neutral-100'
      : 'flex-1 rounded px-2 py-1 text-[11px] text-neutral-500 hover:bg-neutral-50 dark:text-neutral-400 dark:hover:bg-neutral-800'

  return (
    <div className="flex flex-col gap-3">
      {badges.length ? (
        <div className="flex flex-wrap gap-1">
          {badges.map((badge) => (
            <span
              key={badge.id}
              className="rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300"
            >
              {t(`insp.badge.${badge.id}`)}: {badge.value}
            </span>
          ))}
        </div>
      ) : null}

      <div className="flex flex-col gap-2">
        <input
          type="search"
          value={query}
          placeholder={t('insp.search')}
          onChange={(event) => setQuery(event.target.value)}
          className="w-full rounded-md border border-neutral-200 bg-white px-2 py-1.5 text-xs text-neutral-800 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100"
        />
        <div className="flex gap-1 rounded-md border border-neutral-200 p-0.5 dark:border-neutral-700">
          <button type="button" onClick={() => setUsedOnly(false)} className={segClass(!usedOnly)}>
            {t('insp.showAll')}
          </button>
          <button type="button" onClick={() => setUsedOnly(true)} className={segClass(usedOnly)}>
            {t('insp.usedOnly')}
          </button>
        </div>
      </div>

      {sections.length === 0 ? (
        <p className="text-xs text-neutral-500 dark:text-neutral-400">{t('insp.noMatch')}</p>
      ) : (
        <StyleGroupList
          sections={sections}
          node={node}
          design={design}
          searchExpands={searching}
          isOpen={(groupId) => openState[groupId] ?? false}
          onToggle={(groupId) =>
            setOpenState((prev) => ({ ...prev, [groupId]: !(prev[groupId] ?? false) }))
          }
          onWrite={setStyle}
        />
      )}
    </div>
  )
}
