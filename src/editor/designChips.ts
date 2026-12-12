/** The inspector's token vocabulary: scale-derived chips, the badge token of
 *  a value, and the smart write that snaps a typed value to its step.
 *
 *  Pure functions only — the components pass in the field, the design and the
 *  current value, and render what comes back. The small length parse/format
 *  helpers below are a deliberate local copy: .ai/rules/project.md forbids
 *  editor modules importing from src/components/ (where splitLength lives),
 *  and designTokens.ts is frozen for this phase, so its private parseLength
 *  is not reachable from here.
 */
import type { Design, DesignKind } from './designTokens.ts'
import type { StyleField } from './propertyFields.ts'
import type { Node } from './types.ts'

/** One quick value: the label the user sees, the value a click writes. For a
 *  scale chip they are the same string; for a font chip the label is the
 *  family name and the value is the whole stack; a color chip carries the
 *  color it writes as a swatch. */
export type StyleChip = { label: string; value: string; swatch?: string }

/** The maximum number of chips a field shows, scale chips included. */
const MAX_CHIPS = 10
/** The maximum number of scale chips before the field's own extras join. */
const MAX_SCALE_CHIPS = 8
/** The root font size the editor assumes when it compares px with rem. */
const ROOT_FONT_PX = 16

type Length = { amount: number; unit: string }

function parseLength(text: string): Length | undefined {
  const match = /^(-?\d*\.?\d+)(px|rem|em|%|vw|vh|pt)?$/.exec(text.trim())
  if (!match) return undefined
  const amount = Number(match[1])
  return Number.isFinite(amount) ? { amount, unit: match[2] ?? '' } : undefined
}

/** The length in pixels, or undefined when the unit cannot be compared. */
function lengthInPx(length: Length): number | undefined {
  if (length.unit === 'px') return length.amount
  if (length.unit === 'rem') return length.amount * ROOT_FONT_PX
  if (length.unit === '') return length.amount
  return undefined
}

function formatAmount(amount: number): string {
  return String(Number(amount.toFixed(4)))
}

/** The kind's step map, so Design is never indexed with the union type. */
function mapOf(design: Design, kind: DesignKind): Record<string, string> | undefined {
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

/** The unit the chips display in: the field's current unit when it is one the
 *  scale can be converted to, otherwise the scale's own unit. */
function displayUnitOf(current: string | undefined, scaleUnit: string): string {
  if (current === undefined) return scaleUnit
  const parsed = parseLength(current)
  if (!parsed) return scaleUnit
  if (parsed.unit === '' || parsed.unit === 'px' || parsed.unit === 'rem')
    return parsed.unit === '' ? 'px' : parsed.unit
  return scaleUnit
}

/** A step's value rendered in the display unit, or undefined when the step's
 *  unit cannot be converted (an em step stays unrankable). */
function stepInUnit(value: string, unit: string): { label: string; px: number } | undefined {
  const parsed = parseLength(value)
  if (!parsed) return undefined
  const px = lengthInPx(parsed)
  if (px === undefined) return undefined
  if (unit === 'px') return { label: `${formatAmount(px)}px`, px }
  if (unit === 'rem') return { label: `${formatAmount(px / ROOT_FONT_PX)}rem`, px }
  return { label: value, px }
}

/** The chips of one field: the scale steps first (a window biased on the
 *  current value, emitted in ascending order), then the field's own quick
 *  values the scale did not already produce — never more than ten in total. */
export function chipsForField(field: StyleField, design: Design, current?: string): StyleChip[] {
  if (!field.tokenKind) {
    return (field.quick ?? []).map((value) => ({ label: value, value }))
  }

  // Kinds whose values are too long to BE a label — the font stacks and the
  // shadow declarations — label the chip with the step NAME and write the
  // step's value, the same way the font chips name the family.
  if (field.tokenKind === 'font') {
    return Object.entries(design.font.families)
      .slice(0, MAX_CHIPS)
      .map(([name, stack]) => ({ label: name, value: stack.join(', ') }))
  }
  if (field.tokenKind === 'shadow') {
    return Object.entries(design.shadow)
      .slice(0, MAX_CHIPS)
      .map(([name, value]) => ({ label: name, value }))
  }

  // The color kind earns the badge, not chips: its steps are oklch() strings,
  // and ten raw oklch buttons under a color field are unreadable. A swatch
  // grid is a separate decision, out of this phase's scope.
  if (field.tokenKind === 'color') return colorChips(design, current)

  const entries = Object.entries(mapOf(design, field.tokenKind) ?? {})
  const scaleUnit = parseLength(entries[0]?.[1] ?? '')?.unit || 'px'
  const unit = displayUnitOf(current, scaleUnit)

  const rankable: Array<{ label: string; px: number }> = []
  const extras: StyleChip[] = []
  const seen = new Set<string>()
  for (const [, value] of entries) {
    const rendered = stepInUnit(value, unit)
    if (!rendered) {
      // a non-length step (a shadow value, say) is still a scale value
      if (!seen.has(value)) {
        seen.add(value)
        extras.push({ label: value, value })
      }
      continue
    }
    // Two steps can hold the same value (the user sets space-4 to 2rem, which
    // space-8 already holds): one chip per distinct value, the first step wins
    if (seen.has(rendered.label)) continue
    seen.add(rendered.label)
    rankable.push({ label: rendered.label, px: rendered.px })
  }
  // The window walks neighbours by index, so the steps stand in value order
  rankable.sort((left, right) => left.px - right.px)

  const window: StyleChip[] = []
  if (rankable.length > 0) {
    const currentPx =
      current === undefined
        ? undefined
        : lengthInPx(parseLength(current) ?? { amount: 0, unit: '' })
    const anchor =
      currentPx === undefined
        ? 0 // no usable current value: the low window of the scale
        : rankable.reduce(
            (best, step, index) =>
              Math.abs(step.px - currentPx) < Math.abs(rankable[best].px - currentPx)
                ? index
                : best,
            0,
          )
    const order: number[] = [anchor]
    for (let up = anchor + 1, down = anchor - 1; order.length < MAX_SCALE_CHIPS;) {
      if (down >= 0) order.push(down)
      if (order.length >= MAX_SCALE_CHIPS) break
      if (up < rankable.length) order.push(up)
      up += 1
      down -= 1
      if (down < 0 && up >= rankable.length) break
    }
    // the chips stand in value order, not the order the walk found them in
    for (const index of order.sort((left, right) => left - right)) {
      // a chip writes the value its label shows: in the field's unit, so the
      // click never flips the unit select
      window.push({ label: rankable[index].label, value: rankable[index].label })
    }
  }

  const chosen: StyleChip[] = [...window, ...extras.slice(0, MAX_CHIPS - window.length)]

  // A static extra is redundant when its value is already on a SHOWN chip or
  // when its px value is covered by the window in another unit (4px is the
  // 0.25rem step). A scale step OUTSIDE the window is not covered, so its
  // static extra stays reachable when the window moves away from it.
  const own = new Set(chosen.map((chip) => chip.value))
  const coveredPx = new Set(
    rankable
      .filter((step) => window.some((chip) => chip.value === step.label))
      .map((step) => step.px),
  )
  for (const value of field.quick ?? []) {
    if (chosen.length >= MAX_CHIPS) break
    if (own.has(value)) continue
    const parsed = parseLength(value)
    const px = parsed ? lengthInPx(parsed) : undefined
    if (px !== undefined && coveredPx.has(px)) continue
    own.add(value)
    chosen.push({ label: value, value })
  }
  return chosen
}

/** The token of a field's value: the node's own signal when its ref resolves,
 *  otherwise the token whose value matches exactly. Only fields that opted
 *  into the token vocabulary (a `tokenKind`) get a badge — the engine still
 *  tags and propagates every prop, but the inspector only speaks the scales
 *  a field names. */
export function resolveFieldToken(
  design: Design,
  node: Node | null,
  field: StyleField,
  value: string,
): string | undefined {
  if (!field.tokenKind) return undefined
  const signal = node?.tokens?.[field.prop]
  if (signal && resolves(design, signal)) return signal
  return exactToken(design, field.prop, value)
}

type Lab = { L: number; a: number; b: number }

const SRGB_TO_LMS = [
  [0.4122214708, 0.5363325363, 0.0514459929],
  [0.2119034982, 0.6806995451, 0.1073969566],
  [0.0883024619, 0.2817188376, 0.6299787005],
]

/** sRGB (0..1, linearized) → OKLab, per Björn Ottosson's matrices. */
function linearToOklab(r: number, g: number, b: number): Lab {
  const l = SRGB_TO_LMS[0][0] * r + SRGB_TO_LMS[0][1] * g + SRGB_TO_LMS[0][2] * b
  const m = SRGB_TO_LMS[1][0] * r + SRGB_TO_LMS[1][1] * g + SRGB_TO_LMS[1][2] * b
  const s = SRGB_TO_LMS[2][0] * r + SRGB_TO_LMS[2][1] * g + SRGB_TO_LMS[2][2] * b
  const lRoot = Math.cbrt(l)
  const mRoot = Math.cbrt(m)
  const sRoot = Math.cbrt(s)
  return {
    L: 0.2104542553 * lRoot + 0.793617785 * mRoot - 0.0040720468 * sRoot,
    a: 1.9779984951 * lRoot - 2.428592205 * mRoot + 0.4505937099 * sRoot,
    b: 0.0259040371 * lRoot + 0.7827717662 * mRoot - 0.808675766 * sRoot,
  }
}

function parseHexColor(value: string): Lab | null {
  const match = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(value.trim())
  if (!match) return null
  let hex = match[1]
  if (hex.length === 3)
    hex = hex
      .split('')
      .map((part) => part + part)
      .join('')
  else if (hex.length === 8) hex = hex.slice(0, 6)
  const toLinear = (channel: number) => {
    const c = channel / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return linearToOklab(
    toLinear(parseInt(hex.slice(0, 2), 16)),
    toLinear(parseInt(hex.slice(2, 4), 16)),
    toLinear(parseInt(hex.slice(4, 6), 16)),
  )
}

/** Parses `oklch(<L>% <C> <H>)` — the palette's own format — into OKLab. */
function parseOklch(value: string): Lab | null {
  const match =
    /^oklch\(\s*([\d.]+)%?\s+([\d.]+)\s+([\d.]+)(?:deg)?\s*(?:\/\s*[\d.%]+)?\s*\)$/i.exec(
      value.trim(),
    )
  if (!match) return null
  const L = Number(match[1]) / 100
  const c = Number(match[2])
  const hue = (Number(match[3]) * Math.PI) / 180
  return { L, a: c * Math.cos(hue), b: c * Math.sin(hue) }
}

function parseColorPoint(value: string): Lab | null {
  return parseHexColor(value) ?? parseOklch(value)
}

function labDistance(left: Lab, right: Lab): number {
  return Math.hypot(left.L - right.L, left.a - right.a, left.b - right.b)
}

/** The family whose nearest shade is closest to the value — for values the
 *  palette does not carry, the chips show the nearest family instead of an
 *  arbitrary first one. */
function nearestFamily(entries: Array<[string, string]>, current: string): string | undefined {
  const point = parseColorPoint(current)
  if (!point) return undefined
  const best = new Map<string, number>()
  for (const [name, value] of entries) {
    const family = name.includes('-') ? name.slice(0, name.lastIndexOf('-')) : name
    const shade = parseColorPoint(value)
    if (!shade) continue
    const distance = labDistance(point, shade)
    const bestDistance = best.get(family)
    if (bestDistance === undefined || distance < bestDistance) best.set(family, distance)
  }
  let winner: string | undefined
  let winnerDistance = Number.POSITIVE_INFINITY
  for (const [family, distance] of best) {
    if (distance < winnerDistance) {
      winner = family
      winnerDistance = distance
    }
  }
  return winner
}

/** The color chips: the shades of the family the current value belongs to,
 *  named with the color it writes as a swatch (286 raw oklch chips were the
 *  defect this replaces). An off-palette value shows the family nearest to it;
 *  an unparseable value keeps the old first-family behaviour, and a family
 *  with more steps than the cap keeps the window around the current shade. */
function colorChips(design: Design, current?: string): StyleChip[] {
  const entries = Object.entries(design.color)
  if (entries.length === 0) return []
  const familyOf = (name: string) => {
    const dash = name.lastIndexOf('-')
    return dash > 0 ? name.slice(0, dash) : name
  }
  const currentEntry =
    current === undefined ? undefined : entries.find(([, shade]) => shade === current.trim())
  const family = currentEntry
    ? familyOf(currentEntry[0])
    : ((current ? nearestFamily(entries, current) : undefined) ?? familyOf(entries[0][0]))
  const shades = entries.filter(([name]) => familyOf(name) === family)
  if (shades.length === 0) return []

  const anchorIndex = currentEntry
    ? Math.max(
        0,
        shades.findIndex(([name]) => name === currentEntry[0]),
      )
    : 0
  const order: number[] = [anchorIndex]
  for (let up = anchorIndex + 1, down = anchorIndex - 1; order.length < MAX_CHIPS;) {
    if (down >= 0) order.push(down)
    if (order.length >= MAX_CHIPS) break
    if (up < shades.length) order.push(up)
    up += 1
    down -= 1
    if (down < 0 && up >= shades.length) break
  }
  const shown = new Set(order)
  const chips: StyleChip[] = []
  shades.forEach(([name, value], index) => {
    if (shown.has(index)) chips.push({ label: name, value, swatch: value })
  })
  return chips
}

/** The same length in another unit: px and rem convert through the editor's
 *  root-font assumption, and a unit with no basis (a percentage is a share of
 *  the parent) keeps its amount. A non-length value passes through. */
export function convertLength(value: string, unit: string): string {
  const parsed = parseLength(value)
  if (!parsed) return value
  const target = unit || 'px'
  if (target === parsed.unit) return value
  const px = lengthInPx(parsed)
  if (px === undefined) return `${parsed.amount}${target}`
  if (target === 'px') return `${formatAmount(px)}px`
  if (target === 'rem') return `${formatAmount(px / ROOT_FONT_PX)}rem`
  return `${parsed.amount}${target}`
}

/** The value to store for a typed write: the snapped step value when the
 *  field has a scale and the typed value sits inside the snap tolerance. */
export function applyFieldWrite(design: Design, field: StyleField, raw: string): string {
  if (!field.tokenKind) return raw
  return snapTo(design, field.prop, raw)
}

function resolves(design: Design, ref: string): boolean {
  return tokenValue(design, ref) !== undefined
}

function tokenValue(design: Design, ref: string): string | undefined {
  const dash = ref.indexOf('-')
  if (dash <= 0) return undefined
  const kind = ref.slice(0, dash)
  const name = ref.slice(dash + 1)
  if (kind === 'font') {
    const stack = design.font.families[name]
    return stack ? stack.join(', ') : undefined
  }
  if (!isKind(kind)) return undefined
  return mapOf(design, kind)?.[name]
}

function isKind(value: string): value is DesignKind {
  return (
    value === 'color' ||
    value === 'space' ||
    value === 'size' ||
    value === 'font' ||
    value === 'radius' ||
    value === 'shadow' ||
    value === 'screen'
  )
}

/** The token whose value is exactly the given one, scoped to the kinds the
 *  property draws from: a serif stack typed into padding is not a font token,
 *  because padding never draws from the font scale. */
function exactToken(design: Design, prop: string, value: string): string | undefined {
  const text = value.trim()
  for (const kind of kindsForProp(prop)) {
    const map = mapOf(design, kind)
    if (!map) continue
    for (const [name, tokenValue] of Object.entries(map)) {
      if (tokenValue === text) return `${kind}-${name}`
    }
  }
  return undefined
}

/** The scale kinds a property draws from (the prop-to-kind table phase one
 *  established, mirrored here because designTokens.ts is frozen). Only the
 *  props that opted into the vocabulary appear: a prop without a tokenKind
 *  never reaches this table. */
const PROP_KINDS: Record<string, DesignKind[]> = {
  padding: ['space'],
  paddingTop: ['space'],
  paddingRight: ['space'],
  paddingBottom: ['space'],
  paddingLeft: ['space'],
  margin: ['space'],
  marginTop: ['space'],
  marginRight: ['space'],
  marginBottom: ['space'],
  marginLeft: ['space'],
  gap: ['space'],
  rowGap: ['space'],
  columnGap: ['space'],
  width: ['size'],
  height: ['size'],
  maxWidth: ['size'],
  minWidth: ['size'],
  maxHeight: ['size'],
  minHeight: ['size'],
  borderRadius: ['radius'],
  borderTopLeftRadius: ['radius'],
  borderTopRightRadius: ['radius'],
  borderBottomLeftRadius: ['radius'],
  borderBottomRightRadius: ['radius'],
  fontSize: ['text'],
  boxShadow: ['shadow'],
  color: ['color'],
  backgroundColor: ['color'],
  borderColor: ['color'],
  fontFamily: ['font'],
}

function kindsForProp(prop: string): DesignKind[] {
  return PROP_KINDS[prop] ?? []
}

/** The snap, mirroring designTokens.ts's snapToScale for the props above. */
function snapTo(design: Design, prop: string, value: string): string {
  const text = value.trim()
  if (exactToken(design, prop, text)) return text
  const typed = parseLength(text)
  const typedPx = typed ? lengthInPx(typed) : undefined
  if (!typed || typedPx === undefined) return text
  let closest: { token: string; px: number } | undefined
  for (const kind of kindsForProp(prop)) {
    const map = mapOf(design, kind)
    if (!map) continue
    for (const [name, tokenValue] of Object.entries(map)) {
      const parsed = parseLength(tokenValue)
      if (!parsed) continue
      const px = lengthInPx(parsed)
      if (px === undefined) continue
      if (!closest || Math.abs(px - typedPx) < Math.abs(closest.px - typedPx)) {
        closest = { token: `${kind}-${name}`, px }
      }
    }
  }
  if (!closest) return text
  if (Math.abs(closest.px - typedPx) > 0.25 * Math.abs(typedPx)) return text
  if (typed.unit === 'rem') return `${formatAmount(closest.px / ROOT_FONT_PX)}rem`
  return `${formatAmount(closest.px)}px`
}
