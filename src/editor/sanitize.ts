const MAX_VALUE_LENGTH = 200
const MAX_FONT_FAMILY_LENGTH = 200
const CSS_BREAKOUT = /[{}<>`\\]/
const URL_PATTERN = /url\s*\(\s*(['"]?)(.*?)\1\s*\)/gi
const URL_START = /url\s*\(/i
const SCHEME_PATTERN = /^([a-zA-Z][a-zA-Z0-9+.-]*):/
const HEX_COLOR = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i
const COLOR_FUNCTION = /^(?:rgb|rgba|hsl|hsla)\([0-9a-z.%\s,/+-]*\)$/i
const NAMED_COLOR = /^[a-z]+$/i
const FONT_FAMILY = /^[\p{L}\p{N}\s,'"-]+$/u
const INTERNAL_ID = /^[\p{L}\p{N}_.-]+$/u
const DATA_IMAGE = /^data:image\/[a-z0-9.+-]+[;,]/i

const COLOR_PROPS = new Set(['color', 'backgroundColor', 'borderColor'])
const HREF_SCHEMES = new Set(['http:', 'https:', 'mailto:', 'tel:', 'page:', 'asset:'])
const SAFE_ID = /^[\p{L}\p{N}_.-]+$/u

function schemeOf(value: string): string | null {
  const match = SCHEME_PATTERN.exec(value)
  return match ? `${match[1].toLowerCase()}:` : null
}

function isControlCode(code: number): boolean {
  return code <= 0x1f || code === 0x7f
}

function hasControlChars(value: string): boolean {
  for (const char of value) {
    if (isControlCode(char.codePointAt(0) ?? 0)) return true
  }
  return false
}

function stripControl(value: string): string {
  let result = ''
  for (const char of value) {
    if (!isControlCode(char.codePointAt(0) ?? 0)) result += char
  }
  return result
}

function isSafeColor(value: string): boolean {
  return HEX_COLOR.test(value) || COLOR_FUNCTION.test(value) || NAMED_COLOR.test(value)
}

function isSafeCssUrl(raw: string): boolean {
  const value = raw.trim()
  if (!value) return false
  const scheme = schemeOf(value)
  if (!scheme) return true
  if (scheme === 'http:' || scheme === 'https:') return true
  return value.toLowerCase().startsWith('data:image/')
}

export function sanitizeFontFamily(value: string): string {
  const text = value.trim()
  if (!text || text.length > MAX_FONT_FAMILY_LENGTH) return ''
  if (hasControlChars(text) || !FONT_FAMILY.test(text)) return ''
  return text
}

export function sanitizeCssValue(prop: string, value: string | number): string | null {
  if (typeof value === 'number' && !Number.isFinite(value)) return null
  const text = String(value).trim()
  if (!text || text.length > MAX_VALUE_LENGTH) return null
  if (hasControlChars(text) || CSS_BREAKOUT.test(text)) return null

  // numeric ceiling: protect against hostile magnitudes in px/rem/em/%/vh/vw units
  const ceilingNum = parseNumericCeiling(text)
  if (ceilingNum !== null && Math.abs(ceilingNum) > 9999) return null

  const urls: string[] = []
  const withoutUrls = text.replace(URL_PATTERN, (_match, _quote: string, url: string) => {
    urls.push(url)
    return ' '
  })
  if (URL_START.test(withoutUrls)) return null
  if (withoutUrls.includes(';')) return null
  for (const url of urls) {
    if (!isSafeCssUrl(url)) return null
  }

  const lower = text.toLowerCase()
  if (
    lower.includes('expression(') ||
    lower.includes('javascript:') ||
    lower.includes('vbscript:') ||
    lower.includes('-moz-binding') ||
    lower.includes('behavior:') ||
    lower.includes('@import')
  ) {
    return null
  }

  if (COLOR_PROPS.has(prop) && !isSafeColor(text)) return null
  if (prop === 'fontFamily') return sanitizeFontFamily(text) || null
  return text
}

/** A design step value, checked the way its kind demands: a color shade is a
 *  color value (the shade name is not a CSS prop, so the color allowlist would
 *  never run), any other kind is checked against its token name. */
export function sanitizeDesignStep(
  kind: string,
  name: string,
  value: string | number,
): string | null {
  return sanitizeCssValue(kind === 'color' ? 'color' : name, value)
}

export function sanitizeHref(value: string): string {
  const text = stripControl(value).trim()
  if (!text) return '#'
  const scheme = schemeOf(text)
  if (!scheme) return text
  if (!HREF_SCHEMES.has(scheme)) return '#'
  if (scheme === 'page:' || scheme === 'asset:') {
    return INTERNAL_ID.test(text.slice(scheme.length)) ? text : '#'
  }
  return text
}

export function sanitizeMediaSrc(value: string): string {
  const text = stripControl(value).trim()
  if (!text) return ''
  const scheme = schemeOf(text)
  if (!scheme) return text
  if (scheme === 'http:' || scheme === 'https:') return text
  if (scheme === 'asset:') return INTERNAL_ID.test(text.slice(6)) ? text : ''
  if (scheme === 'data:') return DATA_IMAGE.test(text) ? text : ''
  return ''
}

function parseNumericCeiling(text: string): number | null {
  // Parse values like 9999rem, 100vw, 50%, -5em, -9999px etc.
  // Returns the numeric amount, or null if no numeric unit recognized.
  // scientific notation is spelled out so 1e10rem cannot slip past the ceiling
  const match = /^(-?\d*\.?\d+(?:[eE][+-]?\d+)?)(px|rem|em|%|vw|vh|pt)?$/.exec(text.trim())
  if (!match) return null
  const amount = Number(match[1])
  if (!Number.isFinite(amount)) return null
  return amount
}

export function sanitizeId(value: unknown): string {
  if (typeof value !== 'string') return ''
  const text = value.trim()
  if (!text || text.length > MAX_VALUE_LENGTH) return ''
  if (hasControlChars(text)) return ''
  return SAFE_ID.test(text) ? text : ''
}

export const MAX_TREE_DEPTH = 64

export function isWithinDepth(depth: number): boolean {
  return depth <= MAX_TREE_DEPTH
}
