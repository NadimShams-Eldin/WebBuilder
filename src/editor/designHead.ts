import { designIsDefault, COMMITTED_DEFAULT } from './designTokens.ts'
import { resolveMediaSrc } from './assets.ts'
import type { Project } from './types.ts'

/** Emit the design head: @font-face rules for font assets and
 *  :root CSS custom properties for non-default color shades.
 *  Returns '' when the design is entirely default (no deviation,
 *  no font assets) so that render output stays byte-identical. */
export function renderDesignHead(project: Project): string {
  // If the design is missing or matches the committed default, emit nothing
  // so the page HTML is byte-identical to a design-less project.
  if (!project.design || designIsDefault(project.design)) return ''

  const parts: string[] = []

  // (a) @font-face rules for families that have a fontAssets entry,
  //      but only when the referenced asset is a font type.
  //      Non-font assets (e.g. images) in fontAssets produce no font-face rule.
  if (project.design.fontAssets) {
    for (const [familyKey, assetId] of Object.entries(project.design.fontAssets)) {
      const families = project.design.font.families?.[familyKey]
      if (!families || families.length === 0) continue

      // Use the first family name as the font-face font-family.
      const fontFamily = families[0]

      // Find the asset in the project and verify it is a font type.
      const asset = project.assets.find((a) => a.id === assetId)
      if (!asset) continue
      // Only accept the two font mime-types; image assets produce no font-face rule.
      if (asset.mimeType !== 'font/woff2' && asset.mimeType !== 'font/woff') continue

      const src = resolveMediaSrc(project, asset.src)
      if (!src) continue

      parts.push(`@font-face {`)
      parts.push(`  font-family: ${fontFamily};`)
      parts.push(`  src: url('${src}');`)
      parts.push(`}`)
    }
  }

  // (b) :root CSS custom properties for color shades whose value
  //     differs from the default palette.  Skip defaults entirely
  //     (do not emit the whole default palette).
  const defaultColors = COMMITTED_DEFAULT.color
  const customColors = project.design.color

  const diffEntries: [string, string][] = []
  for (const [key, value] of Object.entries(customColors)) {
    const defaultValue = defaultColors[key]
    if (defaultValue === undefined || defaultValue !== value) {
      diffEntries.push([key, value])
    }
  }

  if (diffEntries.length > 0) {
    parts.push(':root {')
    for (const [key, value] of diffEntries) {
      parts.push(`  --color-${key}: ${value};`)
    }
    parts.push(`}`)
  }

  return parts.join('\n') + '\n'
}
