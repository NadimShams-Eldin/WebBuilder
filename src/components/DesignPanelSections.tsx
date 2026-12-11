import { useMemo, useState } from 'react'
import { useI18n } from '../editor/useI18n.ts'
import type { Design, DesignKind } from '../editor/designTokens.ts'
import { useDesignStore } from '../editor/designStore.ts'

const SECTION_CLASS = 'border rounded-md p-3 mb-4 bg-neutral-50 dark:bg-neutral-800'
const TITLE_CLASS = 'text-sm font-semibold text-neutral-700 dark:text-neutral-300 mb-2'
const CONTROL_CLASS = 'ml-2 rounded border border-neutral-300 p-1 dark:border-neutral-600'
const APPLY_CLASS = 'mt-2 px-3 py-1 rounded bg-primary-600 text-white text-sm hover:bg-primary-500'

/** One editable step section: a step chooser, its value, and the apply button.
 *  The chooser and the value carry their label through a wrapping label, so
 *  each control has an accessible name. The displayed value is owned by the
 *  parent, which reads it back from the store after every apply — the panel
 *  never shows a value the design does not hold. */
export function StepSection({
  titleKey,
  stepKey,
  valueKey,
  options,
  step,
  value,
  onStep,
  onValue,
  onSubmit,
}: {
  titleKey: string
  stepKey: string
  valueKey: string
  options: string[]
  step: string
  value: string
  onStep: (step: string) => void
  onValue: (value: string) => void
  onSubmit: () => void
}) {
  const { t } = useI18n()
  return (
    <div className={SECTION_CLASS}>
      <h3 className={TITLE_CLASS}>{t(titleKey)}</h3>
      <label className="flex items-center text-xs text-neutral-500 dark:text-neutral-400">
        {t(stepKey)}:
        <select
          aria-label={t(stepKey)}
          value={step}
          onChange={(event) => onStep(event.target.value)}
          className={`${CONTROL_CLASS} w-24`}
        >
          {options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </label>
      <label className="mt-2 flex items-center text-xs text-neutral-500 dark:text-neutral-400">
        {t(valueKey)}:
        <input
          aria-label={t(valueKey)}
          value={value}
          onChange={(event) => onValue(event.target.value)}
          className={`${CONTROL_CLASS} w-32`}
          type="text"
        />
      </label>
      <button type="button" onClick={onSubmit} className={APPLY_CLASS}>
        {t('design.edit')}
      </button>
    </div>
  )
}

const SHADE_OPTIONS = ['500', '600', '700', '800', '900']

/** The color section: a name, a shade, and the shade's value. */
export function ColorSection({
  colorName,
  shade,
  shadeValue,
  onName,
  onShade,
  onValue,
  onAdd,
}: {
  colorName: string
  shade: string
  shadeValue: string
  onName: (name: string) => void
  onShade: (shade: string) => void
  onValue: (value: string) => void
  onAdd: () => void
}) {
  const { t } = useI18n()
  return (
    <div className={SECTION_CLASS}>
      <h3 className={TITLE_CLASS}>{t('design.colors')}</h3>
      <div className="flex flex-col gap-2">
        <label className="flex gap-2">
          <span className="text-sm text-neutral-600 dark:text-neutral-400">
            {t('design.colorName')}:
          </span>
          <input
            value={colorName}
            onChange={(event) => onName(event.target.value)}
            className="flex-1 rounded border border-neutral-300 p-1 dark:border-neutral-600 bg-neutral-900 dark:text-neutral-100"
          />
        </label>
        <label className="flex gap-2">
          <span className="text-sm text-neutral-600 dark:text-neutral-400">
            {t('design.shade')}:
          </span>
          <select
            value={shade}
            onChange={(event) => onShade(event.target.value)}
            className="rounded border border-neutral-300 p-1 dark:border-neutral-600 w-24"
          >
            {SHADE_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
        <label className="flex gap-2">
          <span className="text-sm text-neutral-600 dark:text-neutral-400">
            {t('design.value')}:
          </span>
          <input
            value={shadeValue}
            onChange={(event) => onValue(event.target.value)}
            type="color"
            className="rounded border border-neutral-300 p-1 dark:border-neutral-600 bg-neutral-900 w-24"
          />
        </label>
        <button type="button" onClick={onAdd} className={APPLY_CLASS}>
          {t('design.add')}
        </button>
      </div>
    </div>
  )
}

/** The kinds the manager edits with a step chooser (font carries families, not
 *  steps, so it has no section here). */
type StepKind = Exclude<DesignKind, 'font'>

/** The map a step kind reads. */
function kindMap(design: Design, kind: StepKind): Record<string, string> {
  return design[kind]
}

/** One editable step section: its own step/value state, seeded from the design
 *  and read back after every apply, so the panel never shows a value the design
 *  does not hold. Split out of DesignPanel so the panel keeps its color and
 *  font state while each step section owns its own. */
export function StepEditor({
  kind,
  titleKey,
  stepKey,
  valueKey,
  defaultStep,
  options,
}: {
  kind: StepKind
  titleKey: string
  stepKey: string
  valueKey: string
  defaultStep: string
  options: string[]
}) {
  const editDesignStep = useDesignStore((s) => s.editStep)
  const [step, setStep] = useState(defaultStep)
  const [value, setValue] = useState(
    () => useDesignStore.getState().design[kind][defaultStep] ?? '',
  )

  const pickStep = (next: string) => {
    setStep(next)
    setValue(useDesignStore.getState().design[kind][next] ?? '')
  }

  const apply = () => {
    if (!step) return
    editDesignStep(kind, step, value)
    setValue(useDesignStore.getState().design[kind][step] ?? value)
  }

  return (
    <StepSection
      titleKey={titleKey}
      stepKey={stepKey}
      valueKey={valueKey}
      options={options}
      step={step}
      value={value}
      onStep={pickStep}
      onValue={setValue}
      onSubmit={apply}
    />
  )
}

/** The step chooser's options: the design's own steps, so an imported scale's
 *  names are editable too. Numeric scales sort numerically; a scale with more
 *  steps than the cap keeps its first ones. */
export function stepOptions(steps: Record<string, string>, cap = 50): string[] {
  const keys = Object.keys(steps)
  const numeric = keys.every((key) => /^\d+$/.test(key))
  const ordered = numeric ? keys.sort((left, right) => Number(left) - Number(right)) : keys
  return ordered.slice(0, cap)
}

/** The manager's five step sections in display order, each seeded with its
 *  default step and its options read from the design's own keys. */
export function StepEditors() {
  const design = useDesignStore((s) => s.design)
  const sections = useMemo(
    () =>
      [
        {
          kind: 'space' as StepKind,
          titleKey: 'design.spacing',
          stepKey: 'design.spaceStep',
          valueKey: 'design.spaceValue',
          defaultStep: '4',
        },
        {
          kind: 'size' as StepKind,
          titleKey: 'design.size',
          stepKey: 'design.sizeStep',
          valueKey: 'design.sizeValue',
          defaultStep: '96',
        },
        {
          kind: 'text' as StepKind,
          titleKey: 'design.text',
          stepKey: 'design.textStep',
          valueKey: 'design.textValue',
          defaultStep: 'lg',
        },
        {
          kind: 'radius' as StepKind,
          titleKey: 'design.radius',
          stepKey: 'design.radiusStep',
          valueKey: 'design.radiusValue',
          defaultStep: 'lg',
        },
        {
          kind: 'screen' as StepKind,
          titleKey: 'design.breakpoints',
          stepKey: 'design.screenStep',
          valueKey: 'design.screenValue',
          defaultStep: 'sm',
        },
      ].map((entry) => ({ ...entry, options: stepOptions(kindMap(design, entry.kind)) })),
    [design],
  )
  return (
    <>
      {sections.map((entry) => (
        <StepEditor
          key={entry.kind}
          kind={entry.kind}
          titleKey={entry.titleKey}
          stepKey={entry.stepKey}
          valueKey={entry.valueKey}
          defaultStep={entry.defaultStep}
          options={entry.options}
        />
      ))}
    </>
  )
}
