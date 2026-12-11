import type { Design, DesignKind } from '../editor/designTokens.ts'
import { sanitizeDesignStep, sanitizeId } from '../editor/sanitize.ts'

/** Add a color with its shades to a design. */
export function addColor(design: Design, name: string, shades: Record<string, string>): Design {
  const safeName = sanitizeId(name)
  if (!safeName) return design
  const newColor: Design['color'] = { ...design.color }
  for (const [shadeKey, shadeValue] of Object.entries(shades)) {
    newColor[`${safeName}-${shadeKey}`] = shadeValue
  }
  return {
    ...design,
    color: newColor,
  }
}

/** Update a specific shade of a color. */
export function updateShade(design: Design, name: string, shade: string, value: string): Design {
  const safeName = sanitizeId(name)
  const safeShade = sanitizeId(shade)
  if (!safeName || !safeShade) return design
  const newColor: Design['color'] = { ...design.color }
  newColor[`${safeName}-${safeShade}`] = value
  return {
    ...design,
    color: newColor,
  }
}

/** Remove a step from a design. */
export function removeStep(design: Design, kind: string, name: string): Design {
  const safeName = sanitizeId(name)
  if (!safeName) return design
  // Only handle known non-font kinds that have flat Record<string, string> maps
  const kindMaps: Record<string, keyof Design> = {
    color: 'color',
    space: 'space',
    size: 'size',
    radius: 'radius',
    shadow: 'shadow',
    screen: 'screen',
  }
  const key = kindMaps[kind]
  if (key === undefined) return design
  // Cast because kind is guaranteed to map to a non-font key
  const designStep: Record<string, string> = design[key] as Record<string, string>
  const newMap: Record<string, string> = { ...designStep }
  delete newMap[safeName]
  return {
    ...design,
    [key]: newMap,
  }
}

/** A family name that survives the CSS font-family sanitizer: the registration
 *  starts from the asset's file name (Lato-Bold.woff2), so the extension is
 *  dropped and the characters the sanitizer rejects (the dot among them)
 *  become hyphens — otherwise the head emits nothing for the family. */
function cssFamilyName(family: string): string {
  return family
    .replace(/\.[^./]+$/, '')
    .replace(/[^\p{L}\p{N}_-]+/gu, '-')
    .replace(/^-+|-+$/g, '')
}

/** Register a font asset under a family name: the asset feeds the family's
 *  stack, and the family is created (as itself) when it does not exist yet. */
export function registerFont(design: Design, family: string, assetId: string): Design {
  const base = sanitizeId(cssFamilyName(family))
  const safeAssetId = sanitizeId(assetId)
  if (!base || !safeAssetId) return design
  // Two file names can derive the same family (Lato Bold vs Lato-Bold): a
  // second registration appends a counter so the first font stays reachable in
  // the head instead of being silently overwritten.
  let safeFamily = base
  let counter = 2
  while (design.fontAssets?.[safeFamily] && design.fontAssets[safeFamily] !== safeAssetId) {
    safeFamily = `${base}-${counter}`
    counter += 1
  }
  const newFontAssets: Design['fontAssets'] = {
    ...(design.fontAssets ?? {}),
    [safeFamily]: safeAssetId,
  }
  const families = { ...design.font.families }
  if (!Array.isArray(families[safeFamily]) || families[safeFamily].length === 0) {
    families[safeFamily] = [safeFamily]
  }
  return {
    ...design,
    fontAssets: newFontAssets,
    font: { families },
  }
}

/** Edit a single step of a value kind (excludes font by type). */
export function editStep(
  design: Design,
  kind: Exclude<DesignKind, 'font'>,
  name: string,
  value: string,
): Design {
  // Runtime guard: the type excludes the font kind (its steps are family
  // stacks, edited through setDesign), but a caller reaching this with a
  // string 'font' would clobber the families with a flat map — refuse it.
  // The cast keeps the compile-time exclusion above while making the runtime
  // check legal.
  if ((kind as string) === 'font') return design
  const safeName = sanitizeId(name)
  const safeValue = safeName ? sanitizeDesignStep(kind, safeName, value) : null
  if (!safeName || safeValue === null) return design
  // Map kind to its concrete record type
  const kindMap: Record<Exclude<DesignKind, 'font'>, Record<string, string>> = {
    color: design.color,
    space: design.space,
    size: design.size,
    radius: design.radius,
    text: design.text,
    shadow: design.shadow,
    screen: design.screen,
  }
  const newMap: Record<string, string> = { ...kindMap[kind] }
  newMap[safeName] = safeValue
  return {
    ...design,
    [kind]: newMap,
  }
}
