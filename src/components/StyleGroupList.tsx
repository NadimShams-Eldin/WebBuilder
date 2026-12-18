import { useI18n } from '../editor/useI18n.ts'
import type { Design } from '../editor/designTokens.ts'
import type { Node } from '../editor/types.ts'
import type { StyleField } from './propertyFields.ts'
import { StyleFieldRow } from './StyleFieldRow.tsx'

type FieldSection = { group: { id: string; labelKey: string }; fields: StyleField[] }

/** The inspector's group sections: the header toggles a group open, and each
 *  field renders its row. Split out of StyleInspector so the inspector keeps
 *  its search and state while this list owns the rows. */
export function StyleGroupList({
  sections,
  node,
  design,
  searchExpands,
  isOpen,
  onToggle,
  onWrite,
}: {
  sections: FieldSection[]
  node: Node
  design: Design
  /** While a search runs, every group shows its matching fields. */
  searchExpands: boolean
  isOpen: (groupId: string) => boolean
  onToggle: (groupId: string) => void
  onWrite: (field: StyleField, value: string) => void
}) {
  const { t } = useI18n()
  return (
    <div className="flex flex-col gap-2">
      {sections.map(({ group, fields }) => {
        const open = searchExpands || isOpen(group.id)
        return (
          <section
            key={group.id}
            className="rounded-md border border-neutral-200 dark:border-neutral-800"
          >
            <button
              type="button"
              onClick={() => onToggle(group.id)}
              className="flex w-full items-center justify-between px-2 py-1.5 text-xs font-semibold text-neutral-600 dark:text-neutral-300"
            >
              <span>{t(group.labelKey)}</span>
              <span className="text-neutral-500 dark:text-neutral-400">{open ? '−' : '+'}</span>
            </button>
            {open ? (
              <div className="flex flex-col gap-2 border-t border-neutral-100 p-2 dark:border-neutral-800">
                {fields.map((field) => {
                  const value = node.style[field.prop]
                  const text = value === undefined ? '' : String(value)
                  return (
                    <StyleFieldRow
                      key={field.prop}
                      field={field}
                      value={text}
                      design={design}
                      node={node}
                      onChange={(next) => onWrite(field, next)}
                    />
                  )
                })}
              </div>
            ) : null}
          </section>
        )
      })}
    </div>
  )
}
