/** The Adobe bridge: the Web-Ready Sizer v3 extension writes its theme as a
 *  Tailwind v4 `@theme` block — the same vocabulary our own default scale is
 *  extracted from. This module reads that block into the project's design and
 *  merges it in: the kinds the file carries replace those scales, and the
 *  kinds it omits stay exactly as they were.
 *
 *  The block is untrusted input: every value passes the same sanitizers the
 *  import path uses, and the array caps hold.
 */
import { defaultDesign, type Design } from './designTokens.ts'
import { sanitizeDesignStep, sanitizeId } from './sanitize.ts'
import { MAX_ARRAY_LENGTH } from './projectJson.ts'

/** The kinds the block can carry, and the prefix each is written under. */
const KIND_PREFIXES: Array<{ prefix: string; kind: 'color' | 'text' | 'radius' | 'space' }> = [
  { prefix: 'color', kind: 'color' },
  { prefix: 'text', kind: 'text' },
  { prefix: 'radius', kind: 'radius' },
  // the sizer writes spacing as --spacing-space-<n>
  { prefix: 'spacing-space', kind: 'space' },
]

/** The first `@theme { … }` body in the source, or null when there is none. */
export function themeBlockBody(css: string): string | null {
  const open = css.indexOf('@theme')
  if (open < 0) return null
  const brace = css.indexOf('{', open)
  if (brace < 0) return null
  const start = brace + 1
  let depth = 1
  for (let index = start; index < css.length; index += 1) {
    const character = css[index]
    if (character === '{') depth += 1
    else if (character === '}') {
      depth -= 1
      if (depth === 0) return css.slice(start, index)
    }
  }
  return null
}

/** The `--<name>: <value>;` pairs of the block. As in a real stylesheet, the
 *  last declaration of a name wins. */
function declarations(body: string): Map<string, string> {
  const pairs = new Map<string, string>()
  const pattern = /--([a-zA-Z0-9_-]+)\s*:\s*([^;}]+)/g
  let match = pattern.exec(body)
  while (match) {
    pairs.set(match[1], match[2].trim())
    match = pattern.exec(body)
  }
  return pairs
}

/** The font stacks: `--font-<name>` holds a comma-separated family list. */
function parseFontFamilies(
  pairs: Map<string, string>,
): { families: Record<string, string[]> } | null {
  const families: Record<string, string[]> = {}
  let count = 0
  for (const [name, value] of pairs) {
    if (!name.startsWith('font-') || name.startsWith('font-weight-')) continue
    const safeName = sanitizeId(name.slice('font-'.length))
    if (!safeName || count >= MAX_ARRAY_LENGTH) continue
    // the quotes around a multi-word family stay: the stack is written into CSS
    // as it is, and "Noto Sans" without its quotes is a different family
    const stack = value
      .split(',')
      .map((entry) => entry.trim())
      .filter((entry) => /^[\p{L}\p{N}\s'",_-]+$/u.test(entry))
    if (stack.length === 0) continue
    families[safeName] = stack
    count += 1
  }
  return Object.keys(families).length > 0 ? { families } : null
}

/** Parses the block into the design scales it carries, or null when it holds
 *  nothing usable. */
export function parseThemeBlock(css: string): Partial<Design> | null {
  const body = themeBlockBody(css)
  if (!body) return null
  const pairs = declarations(body)
  const design: Partial<Design> = {}
  let carried = 0

  for (const { prefix, kind } of KIND_PREFIXES) {
    const steps: Record<string, string> = {}
    let count = 0
    for (const [name, value] of pairs) {
      if (!name.startsWith(`${prefix}-`) || name.startsWith('font-weight-')) continue
      const safeName = sanitizeId(name.slice(prefix.length + 1))
      if (!safeName || count >= MAX_ARRAY_LENGTH) continue
      // the value is checked the way its kind demands
      const safeValue = sanitizeDesignStep(kind, safeName, value)
      if (safeValue === null) continue
      steps[safeName] = safeValue
      count += 1
    }
    if (Object.keys(steps).length > 0) {
      design[kind] = steps
      carried += 1
    }
  }

  const font = parseFontFamilies(pairs)
  if (font) {
    design.font = font
    carried += 1
  }

  return carried > 0 ? design : null
}

/** Overlays the kinds the incoming patch carries onto the current design: the
 *  carried kinds replace, the rest stay. */
export function mergeDesign(current: Design, incoming: Partial<Design>): Design {
  const merged: Design = {
    ...current,
    color: { ...current.color },
    space: { ...current.space },
    size: { ...current.size },
    text: { ...current.text },
    radius: { ...current.radius },
    shadow: { ...current.shadow },
    screen: { ...current.screen },
    font: { families: { ...current.font.families } },
  }
  if (incoming.color) merged.color = incoming.color
  if (incoming.space) merged.space = incoming.space
  if (incoming.size) merged.size = incoming.size
  if (incoming.text) merged.text = incoming.text
  if (incoming.radius) merged.radius = incoming.radius
  if (incoming.shadow) merged.shadow = incoming.shadow
  if (incoming.screen) merged.screen = incoming.screen
  if (incoming.font) {
    merged.font = { ...merged.font, families: incoming.font.families }
    if (incoming.fontAssets) merged.fontAssets = incoming.fontAssets
  }
  return merged
}

/** The default design, for callers that need a base object. */
export { defaultDesign }
