import { normalizeAnimation } from './animation.ts'
import { isSafeAsset, MAX_ASSET_SRC_CHARS } from './assets.ts'
import { normalizeInteractions } from './interactions.ts'
import { createId } from './createNode.ts'
import { reserveProjectIds } from './projectIds.ts'
import { DEFAULT_THEME } from './createProject.ts'
import { isAllowedCssProp } from './cssWhitelist.ts'
import { uniqueSlug } from './pages.ts'
import {
  isWithinDepth,
  sanitizeCssValue,
  sanitizeDesignStep,
  sanitizeFontFamily,
  sanitizeId,
} from './sanitize.ts'
import { defaultDesign, type Design, resolveTokenValue } from './designTokens.ts'

const MAX_TEXT_LENGTH = 20_000
export const MAX_ARRAY_LENGTH = 2_000
import {
  NODE_TYPES,
  type Asset,
  type ButtonType,
  type ComponentDef,
  type FormMethod,
  type InputType,
  type LinkTarget,
  type Node,
  type NodeProps,
  type NodeStyle,
  type NodeType,
  type Page,
  type Project,
  type Theme,
} from './types.ts'

export const PROJECT_JSON_VERSION = 1

export type ProjectParseError =
  'invalid-json' | 'invalid-project' | 'missing-pages' | 'unsupported-version'

export type ProjectParseResult =
  { ok: true; project: Project } | { ok: false; error: ProjectParseError }

const NODE_TYPE_SET = new Set<string>(NODE_TYPES)
const INPUT_TYPES: readonly InputType[] = [
  'text',
  'textarea',
  'select',
  'checkbox',
  'radio',
  'email',
  'password',
]
const BUTTON_TYPES: readonly ButtonType[] = ['button', 'submit', 'reset']
const FORM_METHODS: readonly FormMethod[] = ['get', 'post']
const LINK_TARGETS: readonly LinkTarget[] = ['_self', '_blank']

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function asString(value: unknown, fallback = ''): string {
  if (typeof value !== 'string') return fallback
  return value.length > MAX_TEXT_LENGTH ? value.slice(0, MAX_TEXT_LENGTH) : value
}

function asNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

function asBoolean(value: unknown): boolean | undefined {
  return typeof value === 'boolean' ? value : undefined
}

function asStringArray(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined
  if (value.length > MAX_ARRAY_LENGTH) return undefined
  return value.map((item) => String(item).slice(0, MAX_TEXT_LENGTH))
}

function isNodeType(value: unknown): value is NodeType {
  return typeof value === 'string' && NODE_TYPE_SET.has(value)
}

function sanitizeTheme(value: unknown): Theme {
  if (!isRecord(value)) return { ...DEFAULT_THEME }
  const direction = value.direction === 'ltr' ? 'ltr' : 'rtl'
  const fontFamily = sanitizeFontFamily(asString(value.fontFamily, DEFAULT_THEME.fontFamily))
  const backgroundColor = sanitizeCssValue(
    'backgroundColor',
    asString(value.backgroundColor, DEFAULT_THEME.backgroundColor),
  )
  const textColor = sanitizeCssValue('color', asString(value.textColor, DEFAULT_THEME.textColor))
  return {
    fontFamily: fontFamily || DEFAULT_THEME.fontFamily,
    backgroundColor: backgroundColor || DEFAULT_THEME.backgroundColor,
    textColor: textColor || DEFAULT_THEME.textColor,
    direction,
  }
}

/** Font stacks stay arrays of family names: a stack collapsed into a string
 *  would break resolveTokenValue (families.join) and the font head. */
function sanitizeFamilies(value: Record<string, unknown>): Record<string, string[]> {
  const families: Record<string, string[]> = {}
  let count = 0
  for (const [key, raw] of Object.entries(value)) {
    if (count >= MAX_ARRAY_LENGTH) break
    const name = sanitizeId(key)
    if (!name) continue
    const stack = Array.isArray(raw) ? raw : typeof raw === 'string' ? raw.split(',') : []
    const safe = stack
      .map((family) => (typeof family === 'string' ? sanitizeFontFamily(family) : ''))
      .filter((family) => family.length > 0)
    if (safe.length === 0) continue
    families[name] = safe
    count += 1
  }
  return families
}

export function sanitizeDesign(value: unknown): Design {
  // Seed from default design so partial imports keep the default scale
  let design: Design = defaultDesign()
  if (!isRecord(value)) return design
  // Overlay each kind the payload explicitly carries; omitted kinds keep defaults
  if (value.color && typeof value.color === 'object') {
    design.color = {}
    for (const [key, raw] of Object.entries(value.color)) {
      if (typeof raw === 'string') {
        // the shade name is not a css prop: check the value AS a color
        const safe = sanitizeDesignStep('color', key, raw)
        if (safe !== null) design.color[key] = safe
      }
    }
  }
  if (value.space && typeof value.space === 'object') {
    design.space = {}
    for (const [key, raw] of Object.entries(value.space)) {
      if (typeof raw === 'string') {
        const safe = sanitizeCssValue(key, raw)
        if (safe !== null) design.space[key] = safe
      }
    }
  }
  if (value.size && typeof value.size === 'object') {
    design.size = {}
    for (const [key, raw] of Object.entries(value.size)) {
      if (typeof raw === 'string') {
        const safe = sanitizeCssValue(key, raw)
        if (safe !== null) design.size[key] = safe
      }
    }
  }
  if (
    value.font &&
    typeof value.font === 'object' &&
    'families' in value.font &&
    isRecord((value.font as { families?: unknown }).families)
  ) {
    design.font.families = sanitizeFamilies(
      (value.font as { families: Record<string, unknown> }).families,
    )
  }
  if (value.radius && typeof value.radius === 'object') {
    design.radius = {}
    for (const [key, raw] of Object.entries(value.radius)) {
      if (typeof raw === 'string') {
        const safe = sanitizeCssValue(key, raw)
        if (safe !== null) design.radius[key] = safe
      }
    }
  }
  if (value.text && typeof value.text === 'object') {
    design.text = {}
    for (const [key, raw] of Object.entries(value.text)) {
      if (typeof raw === 'string') {
        const safe = sanitizeCssValue(key, raw)
        if (safe !== null) design.text[key] = safe
      }
    }
  }
  if (value.shadow && typeof value.shadow === 'object') {
    design.shadow = {}
    for (const [key, raw] of Object.entries(value.shadow)) {
      if (typeof raw === 'string') {
        const safe = sanitizeCssValue(key, raw)
        if (safe !== null) design.shadow[key] = safe
      }
    }
  }
  if (value.screen && typeof value.screen === 'object') {
    design.screen = {}
    for (const [key, raw] of Object.entries(value.screen)) {
      if (typeof raw === 'string') {
        const safe = sanitizeCssValue(key, raw)
        if (safe !== null) design.screen[key] = safe
      }
    }
  }
  // fontAssets: a family key → the id of the uploaded font asset.  Only a
  // record of safe ids survives, and the entry count is bounded like the
  // other kinds' payloads.
  if (isRecord(value.fontAssets)) {
    const fontAssets: Record<string, string> = {}
    let count = 0
    for (const [key, raw] of Object.entries(value.fontAssets)) {
      if (count >= MAX_ARRAY_LENGTH) break
      const family = sanitizeId(key)
      const assetId = sanitizeId(raw)
      if (!family || !assetId) continue
      fontAssets[family] = assetId
      count += 1
    }
    if (count > 0) design.fontAssets = fontAssets
  }
  return design
}

function sanitizeStyle(value: unknown): NodeStyle {
  if (!isRecord(value)) return {}
  const style: NodeStyle = {}
  for (const [key, raw] of Object.entries(value)) {
    if (!isAllowedCssProp(key)) continue
    if (typeof raw !== 'string' && typeof raw !== 'number') continue
    const safe = sanitizeCssValue(key, raw)
    if (safe !== null) style[key] = safe
  }
  return style
}

function sanitizeProps(value: unknown): NodeProps {
  if (!isRecord(value)) return {}
  const props: NodeProps = {}
  const text = asString(value.text)
  if (text) props.text = text
  const level = asNumber(value.level)
  if (level && level >= 1 && level <= 6) props.level = level as NodeProps['level']
  if (typeof value.href === 'string') props.href = value.href
  if (LINK_TARGETS.includes(value.target as LinkTarget)) props.target = value.target as LinkTarget
  if (typeof value.src === 'string') props.src = value.src
  if (typeof value.alt === 'string') props.alt = value.alt
  const items = asStringArray(value.items)
  if (items) props.items = items
  const ordered = asBoolean(value.ordered)
  if (ordered !== undefined) props.ordered = ordered
  if (typeof value.name === 'string') props.name = value.name
  if (typeof value.placeholder === 'string') props.placeholder = value.placeholder
  if (INPUT_TYPES.includes(value.inputType as InputType))
    props.inputType = value.inputType as InputType
  const options = asStringArray(value.options)
  if (options) props.options = options
  const checked = asBoolean(value.checked)
  if (checked !== undefined) props.checked = checked
  const disabled = asBoolean(value.disabled)
  if (disabled !== undefined) props.disabled = disabled
  const open = asBoolean(value.open)
  if (open !== undefined) props.open = open
  // the carousel's auto-rotate interval, in whole seconds within 1..60
  const interval = asNumber(value.interval)
  if (interval !== undefined && Number.isInteger(interval) && interval >= 1 && interval <= 60)
    props.interval = interval
  if (typeof value.value === 'string') props.value = value.value
  if (BUTTON_TYPES.includes(value.type as ButtonType)) props.type = value.type as ButtonType
  if (typeof value.action === 'string') props.action = value.action
  if (FORM_METHODS.includes(value.method as FormMethod)) props.method = value.method as FormMethod
  if (typeof value.poster === 'string') props.poster = value.poster
  const controls = asBoolean(value.controls)
  if (controls !== undefined) props.controls = controls
  const autoplay = asBoolean(value.autoplay)
  if (autoplay !== undefined) props.autoplay = autoplay
  const loop = asBoolean(value.loop)
  if (loop !== undefined) props.loop = loop
  if (typeof value.label === 'string') props.label = value.label
  return props
}

function sanitizeNode(
  value: unknown,
  usedIds: Set<string>,
  depth = 0,
  design: Design = defaultDesign(),
): Node | null {
  if (!isRecord(value) || !isNodeType(value.type)) return null
  if (!isWithinDepth(depth)) return null
  let id = sanitizeId(value.id)
  if (!id || usedIds.has(id)) id = createId()
  usedIds.add(id)
  const children = Array.isArray(value.children)
    ? value.children
        .map((child) => sanitizeNode(child, usedIds, depth + 1, design))
        .filter((child): child is Node => Boolean(child))
    : []
  const node: Node = {
    id,
    type: value.type,
    name: asString(value.name, value.type),
    props: sanitizeProps(value.props),
    style: sanitizeStyle(value.style),
    animation: normalizeAnimation(value.animation as Node['animation']),
    interactions: normalizeInteractions(value.interactions),
    children,
  }
  // Sanitize tokens: the KEY must be a css property the renderer emits, and
  // the ref must exist in the project's design — a signal on a property the
  // renderer never writes would let a propagation inject it into node.style.
  const rawTokens = value.tokens
  if (typeof rawTokens === 'object' && !Array.isArray(rawTokens) && rawTokens !== null) {
    const tokens: Record<string, string> = {}
    for (const [key, ref] of Object.entries(rawTokens)) {
      if (!isAllowedCssProp(key)) continue
      if (typeof ref === 'string' && ref) {
        const resolved = resolveTokenValue(design, ref)
        if (resolved !== undefined) tokens[key] = ref
      }
    }
    if (Object.keys(tokens).length > 0) node.tokens = tokens
  }
  const componentId = asString(value.componentId)
  const originId = asString(value.originId)
  if (componentId) node.componentId = componentId
  if (originId) node.originId = originId
  return node
}

function sanitizeAsset(value: unknown, usedIds: Set<string>): Asset | null {
  if (!isRecord(value)) return null
  // Asset src must not go through asString: a real image encodes to megabytes
  // and the generic 20k text cap would truncate it into a broken asset.
  const src = typeof value.src === 'string' ? value.src : ''
  if (!src || src.length > MAX_ASSET_SRC_CHARS) return null
  const name = asString(value.name)
  const mimeType = asString(value.mimeType)
  if (!name) return null
  if (!isSafeAsset(mimeType || 'application/octet-stream', src)) return null
  let id = sanitizeId(value.id)
  if (!id || usedIds.has(id)) id = createId('a')
  usedIds.add(id)
  return { id, name, mimeType: mimeType || 'application/octet-stream', src }
}

function sanitizePage(
  value: unknown,
  usedIds: Set<string>,
  slugs: Page[],
  design: Design = defaultDesign(),
): Page | null {
  if (!isRecord(value)) return null
  const root = sanitizeNode(value.root, usedIds, 0, design)
  if (!root) return null
  let id = sanitizeId(value.id)
  if (!id || usedIds.has(id)) id = createId('p')
  usedIds.add(id)
  const name = asString(value.name, 'page')
  const slug = uniqueSlug(slugs, asString(value.slug, name) || name, id)
  return { id, name, slug, root }
}

export function sanitizeProject(value: unknown): Project | null {
  if (!isRecord(value)) return null
  // The minting sequence restarts with the page. Hold back every id the
  // incoming project owns before any id is handed out, so a reloaded app
  // cannot reuse the id of an existing node — the page root's id, usually.
  reserveProjectIds(value)
  const usedIds = new Set<string>()
  let id = sanitizeId(value.id)
  if (!id) id = createId('prj')
  usedIds.add(id)
  // Sanitize design: fall back to default if absent or invalid
  const rawDesign = value.design
  const design = sanitizeDesign(rawDesign)
  const pagesRaw = Array.isArray(value.pages) ? value.pages : []
  const pages: Page[] = []
  for (const item of pagesRaw) {
    const page = sanitizePage(item, usedIds, pages, design)
    if (page) pages.push(page)
  }
  if (pages.length === 0) return null
  const assetsRaw = Array.isArray(value.assets) ? value.assets : []
  const assets: Asset[] = []
  for (const item of assetsRaw) {
    const asset = sanitizeAsset(item, usedIds)
    if (asset) assets.push(asset)
  }
  const componentsRaw = Array.isArray(value.components) ? value.components : []
  const components: ComponentDef[] = []
  for (const item of componentsRaw) {
    if (!isRecord(item)) continue
    const root = sanitizeNode(item.root, usedIds, 0, design)
    if (!root) continue
    let componentId = sanitizeId(item.id)
    if (!componentId || usedIds.has(componentId)) componentId = createId('cmp')
    usedIds.add(componentId)
    components.push({
      id: componentId,
      name: asString(item.name, 'مكوّن'),
      root,
    })
  }
  const version = asNumber(value.version)
  if (version !== undefined && version > PROJECT_JSON_VERSION) return null
  const theme = sanitizeTheme(value.theme)
  // The content language is its own field, not a reading of the layout: a file
  // written before it existed upgrades from its direction (rtl → ar, ltr →
  // en) exactly once, and an explicit language always wins.
  const language =
    value.language === 'ar' || value.language === 'en'
      ? value.language
      : theme.direction === 'ltr'
        ? 'en'
        : 'ar'
  return {
    id,
    version: PROJECT_JSON_VERSION,
    language,
    name: asString(value.name, 'Qitma'),
    theme,
    design,
    pages,
    assets,
    components,
  }
}

export function parseProjectJson(raw: string): ProjectParseResult {
  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch {
    return { ok: false, error: 'invalid-json' }
  }
  if (!isRecord(value)) return { ok: false, error: 'invalid-project' }
  const version = asNumber(value.version)
  if (version !== undefined && version > PROJECT_JSON_VERSION) {
    return { ok: false, error: 'unsupported-version' }
  }
  const project = sanitizeProject(value)
  if (!project) return { ok: false, error: 'missing-pages' }
  return { ok: true, project }
}

export function serializeProject(project: Project): string {
  return `${JSON.stringify({ ...project, version: PROJECT_JSON_VERSION }, null, 2)}\n`
}

export function projectFileName(project: Project): string {
  const slug = project.name
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\p{L}\p{N}-]+/gu, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
  return `${slug || 'qitma'}.json`
}
