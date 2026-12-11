/** The per-project design token system.
 *
 *  The program speaks Tailwind's measurement vocabulary inside its own UI
 *  while the generated pages stay pure CSS: a token is a named step of a
 *  scale, a node may carry a signal naming the step its value came from,
 *  and the renderer keeps reading `style` — the signal never enters CSS.
 *
 *  The default scale is not written by hand: it is extracted from the
 *  installed Tailwind theme (see scripts/extract-tailwind-defaults.mjs) and
 *  committed as src/editor/defaultDesign.gen.ts.
 */
import type { Node } from './types.ts'
import { DEFAULT_DESIGN } from './defaultDesign.gen.ts'

export type DesignKind =
  'color' | 'space' | 'size' | 'font' | 'radius' | 'shadow' | 'screen' | 'text'

export type Design = {
  /** Shade names: 'blue-500' → '#3b82f6'. */
  color: Record<string, string>
  /** Spacing steps: '4' → '1rem' (the name is the value, not an index). */
  space: Record<string, string>
  /** Size steps: '96' → '24rem'. */
  size: Record<string, string>
  font: {
    /** Font family stacks: 'sans' → ['ui-sans-serif', 'system-ui']. */
    families: Record<string, string[]>
  }
  /** Font family key → the id of the uploaded asset holding its file. */
  fontAssets?: Record<string, string>
  /** Corner radius steps: 'lg' → '0.5rem'. */
  radius: Record<string, string>
  /** Text-size steps: 'base' → '1rem' (the fontSize scale, its own scale). */
  text: Record<string, string>
  /** Shadow steps: 'sm' → '0 1px 3px 0 rgb(0 0 0 / 0.1)'. */
  shadow: Record<string, string>
  /** Breakpoint steps: 'sm' → '40rem' (definition only in phase one). */
  screen: Record<string, string>
}

/** A node carrying the optional token signal.
 *
 *  Task 2 moves `tokens` onto Node itself; until then the signal rides in
 *  this intersection so the editor can already attach it.
 */
export type TokenizedNode = Node & { tokens?: Record<string, string> }

export { COMMITTED_DEFAULT }

const DESIGN_KINDS: readonly DesignKind[] = [
  'color',
  'space',
  'size',
  'font',
  'radius',
  'shadow',
  'screen',
  'text',
]

/** The spacing grid: the Tailwind base step times 1…96 (0.25rem → 24rem). */
const STEP_MULTIPLIERS = 96
/** The root font size the editor assumes when it compares px with rem. */
const ROOT_FONT_PX = 16
/** A typed value snaps to the closest step only this close (25% of the value). */
const SNAP_TOLERANCE = 0.25
/** The opening of Tailwind's default theme block; the deprecated block is skipped. */
const THEME_OPEN = '@theme default {'

/** Which scale a style property draws its values from. */
const PROP_KIND_GROUPS: Array<[DesignKind, string[]]> = [
  [
    'space',
    [
      'padding',
      'paddingTop',
      'paddingRight',
      'paddingBottom',
      'paddingLeft',
      'margin',
      'marginTop',
      'marginRight',
      'marginBottom',
      'marginLeft',
      'gap',
      'rowGap',
      'columnGap',
    ],
  ],
  ['size', ['width', 'height', 'minWidth', 'minHeight', 'maxWidth', 'maxHeight', 'flexBasis']],
  [
    'color',
    [
      'color',
      'backgroundColor',
      'borderColor',
      'borderTopColor',
      'borderRightColor',
      'borderBottomColor',
      'borderLeftColor',
      'outlineColor',
      'fill',
      'stroke',
      'caretColor',
    ],
  ],
  [
    'radius',
    [
      'borderRadius',
      'borderTopLeftRadius',
      'borderTopRightRadius',
      'borderBottomLeftRadius',
      'borderBottomRightRadius',
    ],
  ],
  ['shadow', ['boxShadow', 'textShadow']],
  ['font', ['fontFamily']],
  ['text', ['fontSize']],
]

const PROP_KINDS: Record<string, DesignKind> = {}
for (const [kind, props] of PROP_KIND_GROUPS) {
  for (const prop of props) PROP_KINDS[prop] = kind
}

/** The committed default scale, checked against the Design shape once. */
const COMMITTED_DEFAULT: Design = DEFAULT_DESIGN

/** Reads Tailwind's default theme block out of a theme.css source. */
function themeBlock(css: string): string {
  const start = css.indexOf(THEME_OPEN)
  if (start < 0) return ''
  const open = start + THEME_OPEN.length - 1
  let depth = 0
  for (let index = open; index < css.length; index += 1) {
    const character = css[index]
    if (character === '{') depth += 1
    else if (character === '}') {
      depth -= 1
      if (depth === 0) return css.slice(open + 1, index)
    }
  }
  return css.slice(open + 1)
}

/** Every custom property of the theme block, in source order. */
function themeProperties(css: string): Map<string, string> {
  const properties = new Map<string, string>()
  const pattern = /--([a-zA-Z0-9-]+)\s*:\s*([^;]+);/g
  const block = themeBlock(css)
  let match = pattern.exec(block)
  while (match !== null) {
    const name = match[1]
    // Sub-variables (--text-xs--line-height) belong to their parent step.
    if (!name.includes('--')) {
      properties.set(name, match[2].trim().replace(/\s+/g, ' '))
    }
    match = pattern.exec(block)
  }
  return properties
}

/** Builds the spacing-derived steps: the base step times every multiplier. */
function stepScale(base: string): Record<string, string> {
  const steps: Record<string, string> = {}
  const match = /^(-?\d*\.?\d+)([a-z%]*)$/.exec(base.trim())
  if (!match) return steps
  const amount = Number(match[1])
  const unit = match[2]
  if (!unit || !Number.isFinite(amount)) return steps
  for (let multiplier = 1; multiplier <= STEP_MULTIPLIERS; multiplier += 1) {
    steps[String(multiplier)] = formatLength(amount * multiplier, unit)
  }
  return steps
}

function formatLength(amount: number, unit: string): string {
  return `${formatNumber(amount)}${unit}`
}

/** Formats a scale amount: at most four decimals, no trailing zeros.
 *
 *  The rounding happens once, on the decimal value itself: scaling by 10000
 *  before rounding rounds a tie twice (0.00035 → 0.0004 instead of 0.0003),
 *  and it also loses the fraction of a large value (1000000000000000.5 →
 *  1000000000000000.4).
 */
export function formatNumber(amount: number): string {
  return String(parseFloat(amount.toFixed(4)))
}

/** Splits a font stack into families, quoting the names that need it. */
function fontStack(value: string): string[] {
  return value
    .split(',')
    .map((part) => fontFamily(part.trim()))
    .filter((part) => part.length > 0)
}

function fontFamily(name: string): string {
  const quoted = /^(['"])(.*)\1$/.exec(name)
  const plain = quoted ? quoted[2] : name
  return /\s/.test(plain) ? `"${plain}"` : plain
}

/** Parses the default Tailwind theme into the design shape. */
export function parseTailwindTheme(css: string): Design {
  const properties = themeProperties(css)
  const color: Record<string, string> = {}
  const radius: Record<string, string> = {}
  const text: Record<string, string> = {}
  const shadow: Record<string, string> = {}
  const screen: Record<string, string> = {}
  const families: Record<string, string[]> = {}
  let spacing = ''
  for (const [name, value] of properties) {
    if (name.startsWith('color-')) color[name.slice('color-'.length)] = value
    else if (name.startsWith('radius-')) radius[name.slice('radius-'.length)] = value
    // the text sizes are their own scale (--text-xs … --text-9xl), not the
    // spacing grid
    else if (name.startsWith('text-')) text[name.slice('text-'.length)] = value
    else if (name.startsWith('shadow-')) shadow[name.slice('shadow-'.length)] = value
    else if (name.startsWith('breakpoint-')) screen[name.slice('breakpoint-'.length)] = value
    else if (name.startsWith('font-') && !name.startsWith('font-weight-')) {
      families[name.slice('font-'.length)] = fontStack(value)
    } else if (name === 'spacing') spacing = value
  }
  return {
    color,
    space: stepScale(spacing),
    size: stepScale(spacing),
    font: { families },
    radius,
    text,
    shadow,
    screen,
  }
}

/** The committed default scale, copied so callers may edit it freely. */
export function defaultDesign(): Design {
  return {
    color: { ...COMMITTED_DEFAULT.color },
    space: { ...COMMITTED_DEFAULT.space },
    size: { ...COMMITTED_DEFAULT.size },
    font: { families: cloneFamilies(COMMITTED_DEFAULT.font.families) },
    radius: { ...COMMITTED_DEFAULT.radius },
    text: { ...COMMITTED_DEFAULT.text },
    shadow: { ...COMMITTED_DEFAULT.shadow },
    screen: { ...COMMITTED_DEFAULT.screen },
  }
}

function cloneFamilies(families: Record<string, string[]>): Record<string, string[]> {
  const copy: Record<string, string[]> = {}
  for (const [name, stack] of Object.entries(families)) copy[name] = [...stack]
  return copy
}

/** Reads a token value: 'space-4' → '1rem', 'font-sans' → the font stack. */
export function resolveTokenValue(design: Design, ref: string): string | undefined {
  const dash = ref.indexOf('-')
  if (dash <= 0) return undefined
  const kind = ref.slice(0, dash)
  const name = ref.slice(dash + 1)
  if (kind === 'font') {
    const families = design.font.families[name]
    return families ? families.join(', ') : undefined
  }
  if (!isDesignKind(kind)) return undefined
  return kindMap(design, kind)?.[name]
}

/** Finds the token whose value is exactly the given one. */
export function tokenForValue(
  design: Design,
  prop: string,
  value: string | number,
): string | undefined {
  const text = typeof value === 'number' ? String(value) : value.trim()
  for (const kind of kindsForProp(prop)) {
    if (kind === 'font') {
      for (const [name, stack] of Object.entries(design.font.families)) {
        if (stack.join(', ') === text) return `font-${name}`
      }
      continue
    }
    const map = kindMap(design, kind)
    if (!map) continue
    for (const [name, tokenValue] of Object.entries(map)) {
      if (tokenValue === text) return `${kind}-${name}`
    }
  }
  return undefined
}

/** Snaps a value to the closest step of the scale the property draws from. */
export function snapToScale(
  design: Design,
  prop: string,
  value: string | number,
): { value: string; token?: string } {
  const text = typeof value === 'number' ? String(value) : value.trim()
  const exact = tokenForValue(design, prop, text)
  if (exact) return { value: text, token: exact }
  const typed = parseLength(text)
  const typedPx = typed ? lengthInPx(typed) : undefined
  if (!typed || typedPx === undefined) return { value: text }
  const closest = closestStep(design, prop, typedPx)
  if (!closest) return { value: text }
  const distance = Math.abs(closest.amount - typedPx)
  if (distance > SNAP_TOLERANCE * Math.abs(typedPx)) return { value: text }
  const amount = typed.unit === 'rem' ? closest.amount / ROOT_FONT_PX : closest.amount
  return { value: formatLength(amount, typed.unit), token: closest.token }
}

/** Attaches the token signal of every style value that sits on a step. */
export function attachTokens(design: Design, node: Node): TokenizedNode {
  const tokens: Record<string, string> = {}
  for (const [prop, value] of Object.entries(node.style)) {
    if (value === undefined) continue
    const token = matchToken(design, prop, value)
    if (token) tokens[prop] = token
  }
  if (Object.keys(tokens).length === 0) return { ...node, tokens: undefined }
  return { ...node, tokens }
}

/** True when the design still carries the committed default scale. */
export function designIsDefault(design: Design): boolean {
  return sameDesign(design, COMMITTED_DEFAULT)
}

function isDesignKind(kind: string): kind is DesignKind {
  return (DESIGN_KINDS as readonly string[]).includes(kind)
}

function kindMap(design: Design, kind: DesignKind): Record<string, string> | undefined {
  switch (kind) {
    case 'color':
      return design.color
    case 'space':
      return design.space
    case 'size':
      return design.size
    case 'radius':
      return design.radius
    case 'text':
      return design.text
    case 'shadow':
      return design.shadow
    case 'screen':
      return design.screen
    default:
      return undefined
  }
}

function kindsForProp(prop: string): DesignKind[] {
  const kind = PROP_KINDS[prop]
  return kind ? [kind] : []
}

type Length = { amount: number; unit: string }

function parseLength(text: string): Length | undefined {
  const match = /^(-?\d*\.?\d+)(px|rem|em|%|vw|vh|pt)?$/.exec(text.trim())
  if (!match) return undefined
  const amount = Number(match[1])
  if (!Number.isFinite(amount)) return undefined
  return { amount, unit: match[2] ?? '' }
}

/** The length in pixels, or undefined when the unit cannot be compared. */
function lengthInPx(length: Length): number | undefined {
  if (length.unit === 'px') return length.amount
  if (length.unit === 'rem') return length.amount * ROOT_FONT_PX
  if (length.unit === '') return length.amount
  return undefined
}

/** The closest step of the property's scale, measured in pixels. */
function closestStep(
  design: Design,
  prop: string,
  amount: number,
): { token: string; amount: number } | undefined {
  let closest: { token: string; amount: number } | undefined
  for (const kind of kindsForProp(prop)) {
    const map = kindMap(design, kind)
    if (!map) continue
    for (const [name, tokenValue] of Object.entries(map)) {
      const length = parseLength(tokenValue)
      if (!length) continue
      const step = lengthInPx(length)
      if (step === undefined) continue
      if (!closest || Math.abs(step - amount) < Math.abs(closest.amount - amount)) {
        closest = { token: `${kind}-${name}`, amount: step }
      }
    }
  }
  return closest
}

/** The token of a value, counting a px value equal to a rem step as a match. */
function matchToken(design: Design, prop: string, value: string | number): string | undefined {
  const text = typeof value === 'number' ? String(value) : value.trim()
  const exact = tokenForValue(design, prop, text)
  if (exact) return exact
  const typed = parseLength(text)
  const typedPx = typed ? lengthInPx(typed) : undefined
  if (!typed || typedPx === undefined) return undefined
  for (const kind of kindsForProp(prop)) {
    const map = kindMap(design, kind)
    if (!map) continue
    for (const [name, tokenValue] of Object.entries(map)) {
      const length = parseLength(tokenValue)
      if (!length) continue
      const step = lengthInPx(length)
      if (step === undefined) continue
      if (Math.abs(step - typedPx) < 0.001) return `${kind}-${name}`
    }
  }
  return undefined
}

function sameDesign(left: Design, right: Design): boolean {
  return (
    sameMap(left.color, right.color) &&
    sameMap(left.space, right.space) &&
    sameMap(left.size, right.size) &&
    sameFamilies(left.font.families, right.font.families) &&
    sameMap(left.fontAssets ?? {}, right.fontAssets ?? {}) &&
    sameMap(left.radius, right.radius) &&
    sameMap(left.shadow, right.shadow) &&
    sameMap(left.screen, right.screen)
  )
}

function sameMap(left: Record<string, string>, right: Record<string, string>): boolean {
  const keys = Object.keys(left)
  if (keys.length !== Object.keys(right).length) return false
  return keys.every((key) => right[key] === left[key])
}

function sameFamilies(left: Record<string, string[]>, right: Record<string, string[]>): boolean {
  const keys = Object.keys(left)
  if (keys.length !== Object.keys(right).length) return false
  return keys.every((key) => {
    const stack = right[key]
    const mine = left[key]
    if (!stack || stack.length !== mine.length) return false
    return stack.every((family, index) => family === mine[index])
  })
}
