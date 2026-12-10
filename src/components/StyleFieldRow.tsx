import { useI18n } from '../editor/useI18n.ts'
import type { StyleChip } from '../editor/designChips.ts'
import { FieldControl } from './FieldControl'
import { joinLength, LENGTH_UNITS, splitLength, type StyleField } from './propertyFields.ts'

const QUICK_CLASS =
  'rounded border border-neutral-200 px-1.5 py-0.5 text-[10px] text-neutral-500 hover:border-blue-400 hover:text-blue-600 dark:border-neutral-700 dark:text-neutral-400 dark:hover:border-blue-400 dark:hover:border-blue-300'

/** One property row: its label, the control, the unit select when the field
 *  carries a unit, and the quick chips. The label wraps the control so the
 *  input carries its accessible name (keyboard and AT users, and the E2E);
 *  the chips stay outside the label so their text never joins that name. */
export function StyleFieldRow({
  field,
  value,
  chips,
  token,
  onSnapToToken,
  onChange,
}: {
  field: StyleField
  value: string
  chips: StyleChip[]
  /** The design token this value carries, when it has one. */
  token?: string
  /** Writes the token's current step value back into the field. */
  onSnapToToken?: () => void
  onChange: (raw: string) => void
}) {
  const { t } = useI18n()
  const unit = splitLength(value).unit || 'px'
  return (
    <div className="flex flex-col gap-1">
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
          {token && onSnapToToken ? (
            <button
              type="button"
              aria-label={`${t('insp.badge.token')}: ${token}`}
              title={token}
              onClick={onSnapToToken}
              className="shrink-0 rounded-md border border-blue-200 bg-blue-50 px-1.5 py-1 text-[10px] font-medium text-blue-700 hover:border-blue-400 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-300 dark:hover:bg-blue-900"
            >
              {token}
            </button>
          ) : null}
        </div>
      </label>
      {/* The quick chips stay OUTSIDE the label: inside it their text would
          join the control's accessible name. */}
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
