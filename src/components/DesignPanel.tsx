import { useMemo, useState } from 'react'
import { useI18n } from '../editor/useI18n.ts'
import { useEditorStore } from '../editor/store.ts'
import { useDesignStore } from '../editor/designStore.ts'
import { addColor, registerFont } from './designManagerModel.ts'
import { ColorSection, StepSection } from './DesignPanelSections.tsx'

/** The step chooser's options: the design's own steps, so an imported scale's
 *  names are editable too. Numeric scales sort numerically; a scale with more
 *  steps than the cap keeps its first ones. */
function stepOptions(steps: Record<string, string>, cap = 50): string[] {
  const keys = Object.keys(steps)
  const numeric = keys.every((key) => /^\d+$/.test(key))
  const ordered = numeric ? keys.sort((left, right) => Number(left) - Number(right)) : keys
  return ordered.slice(0, cap)
}

/** Panel for the visual design tokens manager — shows as a new tab in the left
 *  panel. Every value shown is read back from the store after an apply, so the
 *  panel can never display (and then re-write) a value the design does not
 *  hold. Step edits go through the store's propagating editStep action. */
export function DesignPanel() {
  const { t } = useI18n()
  const design = useDesignStore((s) => s.design)
  const spaceOptions = useMemo(() => stepOptions(design.space), [design.space])
  const sizeOptions = useMemo(() => stepOptions(design.size), [design.size])
  const textOptions = useMemo(() => stepOptions(design.text), [design.text])
  const radiusOptions = useMemo(() => stepOptions(design.radius), [design.radius])
  const screenOptions = useMemo(() => stepOptions(design.screen), [design.screen])
  const setDesign = useDesignStore((s) => s.setDesign)
  const editDesignStep = useDesignStore((s) => s.editStep)
  const project = useEditorStore((s) => s.project)

  // ---------- Colors ----------
  const [colorName, setColorName] = useState('')
  const [shade, setShade] = useState('500')
  const [shadeValue, setShadeValue] = useState('')

  const handleAddColor = () => {
    if (!colorName || !shade || !shadeValue) return
    setDesign(addColor(design, colorName, { [shade]: shadeValue }))
    setColorName('')
    setShadeValue('')
  }

  // ---------- Step sections ----------
  // Each section owns a step chooser and a value buffer. Changing the step
  // loads that step's stored value, and applying writes it back: the buffer
  // always follows the design instead of a hardcoded default.
  const [spaceStep, setSpaceStep] = useState('4')
  const [spaceValue, setSpaceValue] = useState(() => design.space['4'] ?? '')
  const pickSpaceStep = (next: string) => {
    setSpaceStep(next)
    setSpaceValue(design.space[next] ?? '')
  }
  const handleEditSpace = () => {
    if (!spaceStep) return
    editDesignStep('space', spaceStep, spaceValue)
    setSpaceValue(useDesignStore.getState().design.space[spaceStep] ?? spaceValue)
  }

  const [sizeStep, setSizeStep] = useState('96')
  const [sizeValue, setSizeValue] = useState(() => design.size['96'] ?? '')
  const pickSizeStep = (next: string) => {
    setSizeStep(next)
    setSizeValue(design.size[next] ?? '')
  }
  const handleEditSize = () => {
    if (!sizeStep) return
    editDesignStep('size', sizeStep, sizeValue)
    setSizeValue(useDesignStore.getState().design.size[sizeStep] ?? sizeValue)
  }

  const [radiusStep, setRadiusStep] = useState('lg')
  const [radiusValue, setRadiusValue] = useState(() => design.radius['lg'] ?? '')
  const pickRadiusStep = (next: string) => {
    setRadiusStep(next)
    setRadiusValue(design.radius[next] ?? '')
  }
  const handleEditRadius = () => {
    if (!radiusStep) return
    editDesignStep('radius', radiusStep, radiusValue)
    setRadiusValue(useDesignStore.getState().design.radius[radiusStep] ?? radiusValue)
  }

  const [textStep, setTextStep] = useState('lg')
  const [textValue, setTextValue] = useState(() => design.text['lg'] ?? '')
  const pickTextStep = (next: string) => {
    setTextStep(next)
    setTextValue(design.text[next] ?? '')
  }
  const handleEditText = () => {
    if (!textStep) return
    editDesignStep('text', textStep, textValue)
    setTextValue(useDesignStore.getState().design.text[textStep] ?? textValue)
  }

  const [screenStep, setScreenStep] = useState('sm')
  const [screenValue, setScreenValue] = useState(() => design.screen['sm'] ?? '')
  const pickScreenStep = (next: string) => {
    setScreenStep(next)
    setScreenValue(design.screen[next] ?? '')
  }
  const handleEditScreen = () => {
    if (!screenStep) return
    editDesignStep('screen', screenStep, screenValue)
    setScreenValue(useDesignStore.getState().design.screen[screenStep] ?? screenValue)
  }

  // ---------- Fonts ----------
  const [fontAssetId, setFontAssetId] = useState('')

  const availableFonts = useMemo(() => {
    if (!project) return []
    return (project.assets ?? [])
      .filter((a) => a.mimeType === 'font/woff2' || a.mimeType === 'font/woff')
      .map((a) => ({ id: a.id, name: a.name }))
  }, [project])

  const handleRegisterFont = () => {
    if (!fontAssetId) return
    const font = availableFonts.find((candidate) => candidate.id === fontAssetId)
    if (!font) return
    setDesign(registerFont(design, font.name, font.id))
    setFontAssetId('')
  }

  return (
    <div className="p-4">
      <h2 className="text-lg font-medium text-neutral-900 dark:text-neutral-100 mb-4">
        {t('design.tokens')}
      </h2>

      <ColorSection
        colorName={colorName}
        shade={shade}
        shadeValue={shadeValue}
        onName={setColorName}
        onShade={setShade}
        onValue={setShadeValue}
        onAdd={handleAddColor}
      />

      <StepSection
        titleKey="design.spacing"
        stepKey="design.spaceStep"
        valueKey="design.spaceValue"
        options={spaceOptions}
        step={spaceStep}
        value={spaceValue}
        onStep={pickSpaceStep}
        onValue={setSpaceValue}
        onSubmit={handleEditSpace}
      />

      <StepSection
        titleKey="design.size"
        stepKey="design.sizeStep"
        valueKey="design.sizeValue"
        options={sizeOptions}
        step={sizeStep}
        value={sizeValue}
        onStep={pickSizeStep}
        onValue={setSizeValue}
        onSubmit={handleEditSize}
      />

      <StepSection
        titleKey="design.text"
        stepKey="design.textStep"
        valueKey="design.textValue"
        options={textOptions}
        step={textStep}
        value={textValue}
        onStep={pickTextStep}
        onValue={setTextValue}
        onSubmit={handleEditText}
      />

      {/* Fonts */}
      <div className="border rounded-md p-3 mb-4 bg-neutral-50 dark:bg-neutral-800">
        <h3 className="text-sm font-semibold text-neutral-700 dark:text-neutral-300 mb-2">
          {t('design.fonts')}
        </h3>
        {availableFonts.length > 0 ? (
          <div className="space-y-2">
            {availableFonts.map((font) => (
              <label key={font.id} className="flex items-center gap-2">
                <input
                  type="radio"
                  name="font-asset"
                  value={font.id}
                  checked={fontAssetId === font.id}
                  onChange={() => setFontAssetId(font.id)}
                  className="rounded border border-neutral-300 p-1 dark:border-neutral-600 bg-neutral-900 dark:text-neutral-100"
                />
                <span className="text-sm text-neutral-700 dark:text-neutral-300">{font.name}</span>
              </label>
            ))}
          </div>
        ) : (
          <p className="text-xs text-neutral-500 dark:text-neutral-400">{t('design.noFonts')}</p>
        )}
        <button
          type="button"
          onClick={handleRegisterFont}
          className="mt-2 px-3 py-1 rounded bg-primary-600 text-white text-sm hover:bg-primary-500"
        >
          {t('design.register')}
        </button>
      </div>

      <StepSection
        titleKey="design.radius"
        stepKey="design.radiusStep"
        valueKey="design.radiusValue"
        options={radiusOptions}
        step={radiusStep}
        value={radiusValue}
        onStep={pickRadiusStep}
        onValue={setRadiusValue}
        onSubmit={handleEditRadius}
      />

      <StepSection
        titleKey="design.breakpoints"
        stepKey="design.screenStep"
        valueKey="design.screenValue"
        options={screenOptions}
        step={screenStep}
        value={screenValue}
        onStep={pickScreenStep}
        onValue={setScreenValue}
        onSubmit={handleEditScreen}
      />
    </div>
  )
}
