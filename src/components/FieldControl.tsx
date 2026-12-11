import type { FieldKind } from './propertyFields.ts'

export const FIELD_CLASS =
  'w-full rounded-md border border-neutral-200 bg-white px-2 py-1.5 text-xs text-neutral-800 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100'

export function FieldControl({
  kind,
  value,
  options,
  onChange,
  ariaLabel,
  min,
  max,
  step,
}: {
  kind: FieldKind
  value: string
  options?: Array<{ value: string; label: string }>
  onChange: (value: string) => void
  /** An explicit accessible name, so sibling controls never join it. */
  ariaLabel?: string
  min?: number
  max?: number
  step?: number
}) {
  if (kind === 'textarea') {
    return (
      <textarea
        rows={3}
        aria-label={ariaLabel}
        className={FIELD_CLASS}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    )
  }

  if (kind === 'select') {
    return (
      <select
        aria-label={ariaLabel}
        className={FIELD_CLASS}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">—</option>
        {(options ?? []).map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    )
  }

  if (kind === 'checkbox') {
    return (
      <input
        type="checkbox"
        aria-label={ariaLabel}
        checked={value === 'true'}
        onChange={(event) => onChange(event.target.checked ? 'true' : 'false')}
      />
    )
  }

  if (kind === 'color') {
    const color = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value) ? value : '#000000'
    return (
      <div className="flex items-center gap-2">
        {/* the picker duplicates the text field's value for pointer users; the
            text field is the one control that carries the accessible name, so
            the picker stays out of the accessibility tree and the tab order */}
        <input
          type="color"
          aria-hidden="true"
          tabIndex={-1}
          className="h-8 w-8 shrink-0 cursor-pointer rounded border border-neutral-200 bg-white dark:border-neutral-700"
          value={color}
          onChange={(event) => onChange(event.target.value)}
        />
        <input
          type="text"
          aria-label={ariaLabel}
          className={FIELD_CLASS}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
    )
  }

  return (
    <input
      type={kind === 'number' ? 'number' : 'text'}
      aria-label={ariaLabel}
      min={kind === 'number' ? min : undefined}
      max={kind === 'number' ? max : undefined}
      step={kind === 'number' ? step : undefined}
      className={FIELD_CLASS}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  )
}
