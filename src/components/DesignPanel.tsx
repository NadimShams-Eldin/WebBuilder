import { useMemo, useState } from 'react'
import { useI18n } from '../editor/useI18n.ts'
import { useEditorStore } from '../editor/store.ts'
import { useDesignStore } from '../editor/designStore.ts'
import { addColor, registerFont } from '../components/designManagerModel.ts'

/** Panel for the visual design tokens manager — shows as a new tab in the left panel. */
export function DesignPanel() {
  const { t } = useI18n()
  const design = useDesignStore((s) => s.design)
  const setDesign = useDesignStore((s) => s.setDesign)
  const project = useEditorStore((s) => s.project)
  // step edits go through the store action: it propagates the new value to
  // every node carrying the token signal and persists with the project
  const editDesignStep = useDesignStore((s) => s.editStep)

  // ---------- Colors ----------
  const [colorName, setColorName] = useState('')
  const [newShade, setNewShade] = useState('500')
  const [shadeValue, setShadeValue] = useState('#')

  const handleAddColor = () => {
    if (!colorName || !newShade || !shadeValue) return
    const shades: Record<string, string> = { [newShade]: shadeValue }
    const newDesign = addColor(design, colorName, shades)
    setDesign(newDesign)
    setColorName('')
    setNewShade('500')
    setShadeValue('')
  }

  // ---------- Spacing ----------
  const [spaceStep, setSpaceStep] = useState('4')
  const [spaceValue, setSpaceValue] = useState('1rem')

  const handleEditSpace = () => {
    if (!spaceStep) return
    editDesignStep('space', spaceStep, spaceValue)
    setSpaceStep('4')
    setSpaceValue('1rem')
  }

  // ---------- Size ----------
  const [sizeStep, setSizeStep] = useState('96')
  const [sizeValue, setSizeValue] = useState('24rem')

  const handleEditSize = () => {
    if (!sizeStep) return
    editDesignStep('size', sizeStep, sizeValue)
    setSizeStep('96')
    setSizeValue('24rem')
  }

  // ---------- Radius ----------
  const [radiusStep, setRadiusStep] = useState('lg')
  const [radiusValue, setRadiusValue] = useState('0.5rem')

  const handleEditRadius = () => {
    if (!radiusStep) return
    editDesignStep('radius', radiusStep, radiusValue)
    setRadiusStep('lg')
    setRadiusValue('0.5rem')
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
    const newDesign = registerFont(design, font.name, font.id)
    setDesign(newDesign)
    setFontAssetId('')
  }

  // ---------- Breakpoints ----------
  const [screenStep, setScreenStep] = useState('sm')
  const [screenValue, setScreenValue] = useState('640px')

  const handleEditScreen = () => {
    if (!screenStep) return
    editDesignStep('screen', screenStep, screenValue)
    setScreenStep('sm')
    setScreenValue('640px')
  }

  return (
    <div className="p-4">
      <h2 className="text-lg font-medium text-neutral-900 dark:text-neutral-100 mb-4">
        {t('design.tokens')}
      </h2>

      {/* Colors */}
      <div className="border rounded-md p-3 mb-4 bg-neutral-50 dark:bg-neutral-800">
        <h3 className="text-sm font-semibold text-neutral-700 dark:text-neutral-300 mb-2">
          {t('design.colors')}
        </h3>
        <div className="flex flex-col gap-2">
          <label className="flex gap-2">
            <span className="text-sm text-neutral-600 dark:text-neutral-400">
              {t('design.colorName')}:
            </span>
            <input
              value={colorName}
              onChange={(e) => setColorName(e.target.value)}
              className="flex-1 rounded border border-neutral-300 p-1 dark:border-neutral-600 bg-neutral-900 dark:text-neutral-100"
            />
          </label>
          <label className="flex gap-2">
            <span className="text-sm text-neutral-600 dark:text-neutral-400">
              {t('design.shade')}:
            </span>
            <select
              value={newShade}
              onChange={(e) => setNewShade(e.target.value)}
              className="rounded border border-neutral-300 p-1 dark:border-neutral-600 w-24"
            >
              <option value="500">500</option>
              <option value="600">600</option>
              <option value="700">700</option>
              <option value="800">800</option>
              <option value="900">900</option>
            </select>
          </label>
          <label className="flex gap-2">
            <span className="text-sm text-neutral-600 dark:text-neutral-400">
              {t('design.value')}:
            </span>
            <input
              value={shadeValue}
              onChange={(e) => setShadeValue(e.target.value)}
              type="color"
              className="rounded border border-neutral-300 p-1 dark:border-neutral-600 bg-neutral-900 w-24"
            />
          </label>
          <button
            onClick={handleAddColor}
            className="mt-1 px-3 py-1 rounded bg-primary-600 text-white text-sm hover:bg-primary-500"
          >
            {t('design.add')}
          </button>
        </div>
      </div>

      {/* Spacing */}
      <div className="border rounded-md p-3 mb-4 bg-neutral-50 dark:bg-neutral-800">
        <h3 className="text-sm font-semibold text-neutral-700 dark:text-neutral-300 mb-2">
          {t('design.spacing')}
        </h3>
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          {t('design.spaceStep')}:
          <select
            aria-label={t('design.spaceStep')}
            value={spaceStep}
            onChange={(e) => setSpaceStep(e.target.value)}
            className="ml-2 rounded border border-neutral-300 p-1 dark:border-neutral-600 w-24"
          >
            <option value="1">1</option>
            <option value="2">2</option>
            <option value="4">4</option>
            <option value="8">8</option>
            <option value="16">16</option>
          </select>
        </p>
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          {t('design.spaceValue')}:
          <input
            aria-label={t('design.spaceValue')}
            value={spaceValue}
            onChange={(e) => setSpaceValue(e.target.value)}
            className="ml-2 rounded border border-neutral-300 p-1 dark:border-neutral-600 w-32"
            type="text"
          />
        </p>
        <button
          onClick={handleEditSpace}
          className="mt-2 px-3 py-1 rounded bg-primary-600 text-white text-sm hover:bg-primary-500"
        >
          {t('design.edit')}
        </button>
      </div>

      {/* Size */}
      <div className="border rounded-md p-3 mb-4 bg-neutral-50 dark:bg-neutral-800">
        <h3 className="text-sm font-semibold text-neutral-700 dark:text-neutral-300 mb-2">
          {t('design.size')}
        </h3>
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          {t('design.sizeStep')}:
          <select
            aria-label={t('design.sizeStep')}
            value={sizeStep}
            onChange={(e) => setSizeStep(e.target.value)}
            className="ml-2 rounded border border-neutral-300 p-1 dark:border-neutral-600 w-24"
          >
            <option value="16">16</option>
            <option value="32">32</option>
            <option value="96">96</option>
            <option value="auto">auto</option>
          </select>
        </p>
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          {t('design.sizeValue')}:
          <input
            aria-label={t('design.sizeValue')}
            value={sizeValue}
            onChange={(e) => setSizeValue(e.target.value)}
            className="ml-2 rounded border border-neutral-300 p-1 dark:border-neutral-600 w-32"
            type="text"
          />
        </p>
        <button
          onClick={handleEditSize}
          className="mt-2 px-3 py-1 rounded bg-primary-600 text-white text-sm hover:bg-primary-500"
        >
          {t('design.edit')}
        </button>
      </div>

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
          onClick={handleRegisterFont}
          className="mt-2 px-3 py-1 rounded bg-primary-600 text-white text-sm hover:bg-primary-500"
        >
          {t('design.register')}
        </button>
      </div>

      {/* Radius */}
      <div className="border rounded-md p-3 mb-4 bg-neutral-50 dark:bg-neutral-800">
        <h3 className="text-sm font-semibold text-neutral-700 dark:text-neutral-300 mb-2">
          {t('design.radius')}
        </h3>
        <p className="text-xs text-neutral-500 dark:text-neutral-300 mb-2">
          {t('design.radiusStep')}:
          <select
            aria-label={t('design.radiusStep')}
            value={radiusStep}
            onChange={(e) => setRadiusStep(e.target.value)}
            className="ml-2 rounded border border-neutral-300 p-1 dark:border-neutral-600 w-24"
          >
            <option value="sm">sm</option>
            <option value="md">md</option>
            <option value="lg">lg</option>
            <option value="xl">xl</option>
          </select>
        </p>
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          {t('design.radiusValue')}:
          <input
            aria-label={t('design.radiusValue')}
            value={radiusValue}
            onChange={(e) => setRadiusValue(e.target.value)}
            className="ml-2 rounded border border-neutral-300 p-1 dark:border-neutral-600 w-32"
            type="text"
            step="0.1"
          />
        </p>
        <button
          onClick={handleEditRadius}
          className="mt-2 px-3 py-1 rounded bg-primary-600 text-white text-sm hover:bg-primary-500"
        >
          {t('design.edit')}
        </button>
      </div>

      {/* Breakpoints */}
      <div className="border rounded-md p-3 bg-neutral-50 dark:bg-neutral-800">
        <h3 className="text-sm font-semibold text-neutral-700 dark:text-neutral-300 mb-2">
          {t('design.breakpoints')}
        </h3>
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          {t('design.screenStep')}:
          <select
            aria-label={t('design.screenStep')}
            value={screenStep}
            onChange={(e) => setScreenStep(e.target.value)}
            className="ml-2 rounded border border-neutral-300 p-1 dark:border-neutral-600 w-24"
          >
            <option value="sm">sm</option>
            <option value="md">md</option>
            <option value="lg">lg</option>
            <option value="xl">xl</option>
          </select>
        </p>
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          {t('design.screenValue')}:
          <input
            aria-label={t('design.screenValue')}
            value={screenValue}
            onChange={(e) => setScreenValue(e.target.value)}
            className="ml-2 rounded border border-neutral-300 p-1 dark:border-neutral-600 w-32"
            type="text"
          />
        </p>
        <button
          onClick={handleEditScreen}
          className="mt-2 px-3 py-1 rounded bg-primary-600 text-white text-sm hover:bg-primary-500"
        >
          {t('design.edit')}
        </button>
      </div>
    </div>
  )
}
