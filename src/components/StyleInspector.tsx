import { useMemo, useState } from 'react'
import { applyFieldWrite, chipsForField, resolveFieldToken } from '../editor/designChips.ts'
import { useDesignStore } from '../editor/designStore.ts'
import { resolveTokenValue } from '../editor/designTokens.ts'
import { filterStyleFields, styleBadges } from '../editor/styleInspector.ts'
import type { Node, NodeStyle } from '../editor/types.ts'
import { useI18n } from '../editor/useI18n.ts'
import { joinLength, splitLength, STYLE_GROUPS, type StyleField } from './propertyFields.ts'
import { StyleFieldRow } from './StyleFieldRow.tsx'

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

  const setStyle = (field: StyleField, raw: string) => {
    let value = raw
    if (field.unit && raw !== '' && splitLength(raw).unit === '') {
      value = joinLength(raw, 'px')
    }
    // the smart write: a value inside the snap tolerance takes its step
    value = applyFieldWrite(design, field, value)
    onChange({ [field.prop]: value === '' ? undefined : value })
  }

  /** Writes the token's current step value back into the field. */
  const snapToToken = (field: StyleField, token: string) => {
    const next = resolveTokenValue(design, token)
    if (next) onChange({ [field.prop]: next })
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
        <p className="text-xs text-neutral-400">{t('insp.noMatch')}</p>
      ) : (
        <div className="flex flex-col gap-2">
          {sections.map(({ group, fields }) => {
            const open = searching || openState[group.id]
            return (
              <section
                key={group.id}
                className="rounded-md border border-neutral-200 dark:border-neutral-800"
              >
                <button
                  type="button"
                  onClick={() => setOpenState((prev) => ({ ...prev, [group.id]: !open }))}
                  className="flex w-full items-center justify-between px-2 py-1.5 text-xs font-semibold text-neutral-600 dark:text-neutral-300"
                >
                  <span>{t(group.labelKey)}</span>
                  <span className="text-neutral-400">{open ? '−' : '+'}</span>
                </button>
                {open ? (
                  <div className="flex flex-col gap-2 border-t border-neutral-100 p-2 dark:border-neutral-800">
                    {fields.map((field) => {
                      const value = node.style[field.prop]
                      const text = value === undefined ? '' : String(value)
                      const token = resolveFieldToken(design, node, field, text)
                      return (
                        <StyleFieldRow
                          key={field.prop}
                          field={field}
                          value={text}
                          chips={chipsForField(field, design, text)}
                          token={token}
                          onSnapToToken={token ? () => snapToToken(field, token) : undefined}
                          onChange={(next) => setStyle(field, next)}
                        />
                      )
                    })}
                  </div>
                ) : null}
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}
