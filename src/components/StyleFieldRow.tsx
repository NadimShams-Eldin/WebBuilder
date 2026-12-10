import { useMemo } from 'react'
import { chipsForField, resolveFieldToken } from '../editor/designChips.ts'
import { resolveTokenValue } from '../editor/designTokens.ts'
import type { Design } from '../editor/designTokens.ts'
import type { Node } from '../editor/types.ts'
import { useI18n } from '../editor/useI18n.ts'
import { FieldControl } from './FieldControl'
import { joinLength, LENGTH_UNITS, splitLength, type StyleField } from './propertyFields.ts'

const QUICK_CLASS =
  'rounded border border-neutral-200 px-1.5 py-0.5 text-[10px] text-neutral-500 hover:border-blue-400 hover:text-blue-600 dark:border-neutral-700 dark:text-neutral-400 dark:hover:border-blue-400 dark:hover:text-blue-300'

const BADGE_CLASS =
  'shrink-0 rounded-md border border-blue-200 bg-blue-50 px-1.5 py-1 text-[10px] font-medium text-blue-700 hover:border-blue-400 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-300 dark:hover:bg-blue-900'

/** One property row: its label, the control, the unit select when the field
 *  carries a unit, the token badge, and the quick chips. The label wraps the
 *  control so the input carries its accessible name (keyboard and AT users,
 *  and the E2E); the chips stay outside the label so their text never joins
 *  that name. The chips and the badge token are derived once per
 *  field/design/node change, not on every render of the inspector. */
export function StyleFieldRow({
  field,
  value,
  design,
  node,
  onChange,
}: {
  field: StyleField
  value: string
  design: Design
  node: Node
  onChange: (raw: string) => void
}) {
  const { t } = useI18n()
  const unit = splitLength(value).unit || 'px'
  const { chips, token } = useMemo(
    () => ({
      chips: chipsForField(field, design, value),
      token: resolveFieldToken(design, node, field, value),
    }),
    [field, design, node, value],
  )

  /** Writes the token's current step value back into the field. */
  const snapToToken = () => {
    const next = token ? resolveTokenValue(design, token) : undefined
    if (next) onChange(next)
  }

  return (
    <div data-row={field.prop} className="flex flex-col gap-1">
      <label className="flex flex-col gap-1">
        <span className="text-xs text-neutral-500 dark:text-neutral-400">{t(field.labelKey)}</span>
        <div className="flex items-start gap-1">
          <div className="min-w-0 flex-1">
            <FieldControl
              kind={field.kind}
              value={value}
              options={field.optionKeys?.map((option) => ({
                value: option.value,
                label: option.labelKey ? t(option.labelKey) : option.value,
              }))}
              onChange={(next) => onChange(next)}
            />
          </div>
          {field.unit ? (
            <select
              aria-label={t('insp.unit')}
              title={t('insp.unit')}
              value={unit}
              onChange={(event) => {
                const parsed = splitLength(value)
                if (parsed.number === '') return
                onChange(joinLength(parsed.number, event.target.value))
              }}
              className="shrink-0 rounded-md border border-neutral-200 bg-white px-1 py-1.5 text-xs text-neutral-600 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"
            >
              {LENGTH_UNITS.map((candidate) => (
                <option key={candidate} value={candidate}>
                  {candidate}
                </option>
              ))}
            </select>
          ) : null}
          {token ? (
            <button
              type="button"
              aria-label={`${t('insp.badge.token')}: ${token}`}
              title={token}
              onClick={snapToToken}
              className={BADGE_CLASS}
            >
              {token}
            </button>
          ) : null}
        </div>
      </label>
      {chips.length ? (
        <div className="flex flex-wrap gap-1">
          {chips.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={() => onChange(chip.value)}
              className={QUICK_CLASS}
            >
              {chip.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
