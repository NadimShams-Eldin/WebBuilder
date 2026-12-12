import { designIsDefault, COMMITTED_DEFAULT } from './designTokens.ts'
import { resolveMediaSrc } from './assets.ts'
import { sanitizeDesignStep, sanitizeFontFamily, sanitizeId } from './sanitize.ts'
import type { Asset, Project } from './types.ts'

/** The font mime types the asset library accepts. */
const FONT_TYPES = new Set<string>(['font/woff2', 'font/woff'])

/** A font file reaches the head only as a well-formed data URL of its own
 *  mime type: the project file is untrusted input and the head is written
 *  into the page as it is. */
const FONT_DATA_URL = /^data:(font\/woff2|font\/woff);base64,([A-Za-z0-9+/]+={0,2})$/

/** The resolved source of a font asset, or '' when it is not a font file. */
function fontSrc(project: Project, asset: Asset): string {
  const src = resolveMediaSrc(project, asset.src)
  const match = FONT_DATA_URL.exec(src)
  if (!match || match[1] !== asset.mimeType) return ''
  return src
}

/** The custom properties the head emits, mapped value → `--color-*` name.
 *  Built once per render so the declarations and the block stay two views of
 *  one list: the head declares exactly what the rules reference. */
export function designColorVars(design: Project['design']): Map<string, string> {
  const vars = new Map<string, string>()
  if (!design) return vars
  const defaultColors = COMMITTED_DEFAULT.color
  // the palette is the user's own, but an imported file can carry thousands of
  // shades and every one would land in every exported page's style: cap the
  // head at a sane palette and record the cost in the ledger
  for (const [key, value] of Object.entries(design.color)) {
    if (vars.size >= 200) break
    const defaultValue = defaultColors[key]
    if (defaultValue !== undefined && defaultValue === value) continue
    const name = sanitizeId(key)
    if (!name) continue
    const safeValue = sanitizeDesignStep('color', name, value)
    if (safeValue === null) continue
    vars.set(safeValue, `--color-${name}`)
  }
  return vars
}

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
      if (!Array.isArray(families) || families.length === 0) continue

      // Use the first family name as the font-face font-family.
      const fontFamily = sanitizeFontFamily(families[0])
      if (!fontFamily) continue

      // Find the asset in the project and verify it is a font type.
      const asset = project.assets.find((a) => a.id === assetId)
      if (!asset) continue
      // Only accept the two font mime-types; image assets produce no font-face rule.
      if (!FONT_TYPES.has(asset.mimeType)) continue

      const src = fontSrc(project, asset)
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
  const colorVars = designColorVars(project.design)
  if (colorVars.size > 0) {
    parts.push(':root {')
    for (const [value, name] of colorVars) {
      parts.push(`  ${name}: ${value};`)
    }
    parts.push(`}`)
  }

  // A design that deviates only in a kind with no head output (an edited screen
  // step) must not leave a bare newline inside the style element.
  if (parts.length === 0) return ''
  return parts.join('\n') + '\n'
}
