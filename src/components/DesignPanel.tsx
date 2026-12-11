import { useMemo, useState } from 'react'
import { useI18n } from '../editor/useI18n.ts'
import { useEditorStore } from '../editor/store.ts'
import { useDesignStore } from '../editor/designStore.ts'
import { addColor, registerFont } from './designManagerModel.ts'
import { ColorSection, StepEditors } from './DesignPanelSections.tsx'

/** Panel for the visual design tokens manager — shows as a new tab in the left
 *  panel. Every value shown is read back from the store after an apply, so the
 *  panel can never display (and then re-write) a value the design does not
 *  hold. The color and font state lives here; the step sections own theirs
 *  (StepEditors), which keeps this panel's function short. */
export function DesignPanel() {
  const { t } = useI18n()
  const design = useDesignStore((s) => s.design)
  const setDesign = useDesignStore((s) => s.setDesign)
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

      <StepEditors />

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
    </div>
  )
}
