import { ANIMATION_SCRIPT_BODY, normalizeAnimation, renderAnimationCss } from './animation.ts'
import { interactionAttr, INTERACTION_SCRIPT_BODY } from './interactions.ts'
import { MODAL_SCRIPT_BODY } from './blockInteractions.ts'
import { CAROUSEL_SCRIPT_BODY } from './blockInteractions.ts'
import { cssClassName, filterStyle, toKebabCase } from './cssWhitelist.ts'
import { parseAssetHref, resolveMediaSrc } from './assets.ts'
import { DEFAULT_LANGUAGE, DEFAULT_THEME } from './createProject.ts'
import { pageFileName, resolveHref } from './pages.ts'
import { sanitizeCssValue, sanitizeFontFamily, sanitizeHref, sanitizeMediaSrc } from './sanitize.ts'
import { carouselCss, modalCss, tabsCss, toggleCss } from './renderBlocks.ts'
import { translate } from './i18n.ts'
import { designColorVars, renderDesignHead } from './designHead.ts'
import { EDITOR_SCRIPT, PREVIEW_SCRIPT } from './canvasScripts.ts'
import type { Node, NodeStyle, Page, Project } from './types.ts'

/** The content language of a rendered page. It is the project's own field: a
 *  file without one (built in memory by a test, or a very old import) reads as
 *  the default language — the layout direction never decides it (C3's
 *  temporary derivation, replaced by the `language` field). */
function projectLang(project: Project): 'ar' | 'en' {
  if (project.language === 'ar' || project.language === 'en') return project.language
  return DEFAULT_LANGUAGE
}

/** The language of the rendered content. Without a project there is nothing
 *  to derive it from, so Arabic — the default direction — is assumed. */
function contentLang(project?: Project): 'ar' | 'en' {
  return project ? projectLang(project) : 'ar'
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function escapeAttr(value: string): string {
  return escapeHtml(value)
}

function classNameFor(id: string): string {
  return cssClassName(id)
}

function styleToDeclarations(style: NodeStyle, tokens?: Map<string, string>): string {
  return filterStyle(style)
    .flatMap(([prop, value]) => {
      const safe = sanitizeCssValue(prop, value)
      if (!safe) return []
      const ref = tokens?.get(safe)
      return [`${toKebabCase(prop)}: ${ref ? `var(${ref})` : safe}`]
    })
    .join('; ')
}

function attr(name: string, value: string | number | boolean | undefined): string {
  if (value === undefined || value === false) return ''
  if (value === true) return ` ${name}`
  return ` ${name}="${escapeAttr(String(value))}"`
}

function animationAttrs(node: Node): string {
  const animation = normalizeAnimation(node.animation)
  const ix = interactionAttr(node)
  let extra = ''
  if (animation) {
    extra += `${attr('data-qanim', animation.trigger)}${attr('data-qeffect', animation.effect)}`
  }
  if (ix) extra += attr('data-qix', ix)
  return extra
}

function openTag(tag: string, node: Node, extra = ''): string {
  const cls = escapeAttr(classNameFor(node.id))
  return `<${tag} class="${cls}" data-qid="${escapeAttr(node.id)}" data-qtype="${node.type}"${animationAttrs(node)}${extra}>`
}

function voidTag(tag: string, node: Node, extra = ''): string {
  const cls = escapeAttr(classNameFor(node.id))
  return `<${tag} class="${cls}" data-qid="${escapeAttr(node.id)}" data-qtype="${node.type}"${animationAttrs(node)}${extra} />`
}

export type AssetUrlFn = (assetId: string) => string

function mediaSrc(
  project: Project | undefined,
  src: string | undefined,
  assetUrl?: AssetUrlFn,
): string {
  if (!src) return ''
  const assetId = parseAssetHref(src)
  const resolved = assetId ? (assetUrl ? assetUrl(assetId) : resolveMediaSrc(project, src)) : src
  return sanitizeMediaSrc(resolved)
}

function renderChildren(
  node: Node,
  project?: Project,
  resolveLinks = false,
  assetUrl?: AssetUrlFn,
): string {
  return node.children.map((child) => renderHtml(child, project, resolveLinks, assetUrl)).join('')
}

/** The tabs block: radios, the labeled bar, and one hidden-able panel per slide.
 *  The id with no css name renders nothing, same as every block below. */
function renderTabs(
  node: Node,
  project: Project | undefined,
  resolveLinks: boolean,
  assetUrl: AssetUrlFn | undefined,
): string {
  const cls = classNameFor(node.id)
  if (!cls) return ''
  const radios = node.children
    .map(
      (_child, i) =>
        `<input type="radio" name="${cls}" id="${cls}-r-${i}" class="${cls}-radio ${cls}-radio-${i}"${i === 0 ? ' checked' : ''} />`,
    )
    .join('')
  const labels = node.children
    .map(
      (child, i) =>
        `<label class="${cls}-tab ${cls}-tab-${i}" for="${cls}-r-${i}">${escapeHtml(child.name)}</label>`,
    )
    .join('')
  const panels = node.children
    .map(
      (child, i) =>
        `<div class="${cls}-panel ${cls}-panel-${i}">${renderHtml(child, project, resolveLinks, assetUrl)}</div>`,
    )
    .join('')
  const bar = node.children.length ? `<div class="${cls}-bar">${labels}</div>` : ''
  return `${openTag('div', node)}${radios}${bar}${panels}</div>`
}

/** The carousel block (APG pattern): the pause control precedes the rotating
 *  content in the tab order, one named dot per slide, slides hidden from the
 *  accessibility tree, and a live region that is off while it rotates. */
function renderCarousel(
  node: Node,
  project: Project | undefined,
  resolveLinks: boolean,
  assetUrl: AssetUrlFn | undefined,
): string {
  const cls = classNameFor(node.id)
  if (!cls || node.children.length === 0) return ''
  const lang = contentLang(project)
  const label = escapeAttr(translate(lang, 'carousel.label'))
  const slideLabel = escapeAttr(translate(lang, 'carousel.slide'))
  const prevLabel = escapeAttr(translate(lang, 'carousel.prev'))
  const nextLabel = escapeAttr(translate(lang, 'carousel.next'))
  const total = node.children.length
  const statusTemplate = translate(lang, 'carousel.slideStatus')
  const positionTemplate = translate(lang, 'carousel.position')
  const statusText = escapeHtml(
    statusTemplate.replace('{current}', '1').replace('{total}', String(total)),
  )
  const interval = node.props.interval
  const rotates =
    typeof interval === 'number' && Number.isFinite(interval) && interval >= 1 && interval <= 60
  const toggle = rotates
    ? `<button type="button" class="${cls}-toggle" data-qcarousel-toggle="${cls}" data-qcarousel-interval="${Math.floor(interval)}" data-qcarousel-label="${escapeAttr(translate(lang, 'carousel.pause'))}|${escapeAttr(translate(lang, 'carousel.play'))}" aria-label="${escapeAttr(translate(lang, 'carousel.pause'))}">${escapeHtml(translate(lang, 'carousel.pause'))}</button>`
    : ''
  const prev = `<button type="button" class="${cls}-prev" data-qcarousel-prev="${cls}" aria-label="${prevLabel}">${prevLabel}</button>`
  const next = `<button type="button" class="${cls}-next" data-qcarousel-next="${cls}" aria-label="${nextLabel}">${nextLabel}</button>`
  const controls = `<div class="${cls}-controls">${toggle}${prev}${next}</div>`
  const dots = node.children
    .map((_child, index) => {
      const current = index === 0
      return `<button type="button" class="${cls}-dot" data-qcarousel-dot="${index}"${current ? ' aria-current="true"' : ''} aria-label="${slideLabel} ${index + 1}"></button>`
    })
    .join('')
  const dotsBar = `<div class="${cls}-dots">${dots}</div>`
  const slides = node.children
    .map((child, index) => {
      const hidden = index === 0 ? '' : ' hidden'
      // the slide's own label is its position (APG: "2 of 4"); the word
      // "slide" is the roledescription, not part of the label
      const position = escapeAttr(
        positionTemplate.replace('{current}', String(index + 1)).replace('{total}', String(total)),
      )
      return `<div class="${cls}-slide" role="group" aria-roledescription="${slideLabel}" aria-label="${position}" data-qcarousel-slide="${index}"${hidden}>${renderHtml(child, project, resolveLinks, assetUrl)}</div>`
    })
    .join('')
  // APG: while the carousel rotates on its own the announcements would
  // interrupt everything the user reads, so the live region is off; it turns
  // polite the moment rotation stops (the script flips the attribute).
  const live = rotates ? 'off' : 'polite'
  const status = `<span class="${cls}-status" role="status" aria-live="${live}" data-qcarousel-status="${cls}" data-qcarousel-template="${escapeAttr(statusTemplate)}">${statusText}</span>`
  // the container is a region: aria-roledescription alone rides on a
  // generic div (APG), and the label is the designer's name for it
  return `<div class="${cls}" role="region" data-qcarousel="${cls}" aria-roledescription="${label}" aria-label="${escapeHtml(node.name)}">${controls}<div class="${cls}-track">${slides}</div>${dotsBar}${status}</div>`
}

/** The modal block: the first child is the trigger (a real button when it is
 *  not natively interactive), the rest is the dialog's body. */
function renderModal(
  node: Node,
  project: Project | undefined,
  resolveLinks: boolean,
  assetUrl: AssetUrlFn | undefined,
): string {
  const cls = classNameFor(node.id)
  if (!cls || node.children.length < 2) return ''
  const open = node.props.open === true
  const trigger = node.children[0]
  const content = node.children.slice(1)
  const hidden = open ? '' : ' hidden'
  const closeLabel = escapeAttr(translate(contentLang(project), 'modal.close'))

  // Determine if the first child is a natively interactive element.
  // The node 'type' corresponds to the HTML element it renders as:
  // button → <button>, link → <a>, input → <input>, select → <select>, textarea → <textarea>
  const nativeTypes: Record<string, boolean> = {
    button: true,
    link: true,
    input: true,
    select: true,
    textarea: true,
  }
  const isNativeTrigger = nativeTypes[trigger.type] === true

  let triggerHtml
  if (isNativeTrigger) {
    // Keep current span wrapper for native triggers (no nested button)
    triggerHtml = `<span class="${cls}-trigger" data-qmodal-open="${cls}">${renderHtml(trigger, project, resolveLinks, assetUrl)}</span>`
  } else {
    // Render non-native trigger (heading, image, text, etc.) inside a real <button>
    // so keyboard and AT get native semantics. No onclick — the existing
    // delegated click handler is the single activation path.
    triggerHtml = `<button type="button" class="${cls}-trigger" data-qmodal-open="${cls}">${renderHtml(trigger, project, resolveLinks, assetUrl)}</button>`
  }

  const body = content.map((child) => renderHtml(child, project, resolveLinks, assetUrl)).join('')
  const dialog =
    `<div class="${cls}-dialog" role="dialog" aria-modal="true" aria-label="${escapeHtml(node.name)}" data-qmodal-dialog="${cls}">` +
    body +
    `<button type="button" class="${cls}-close" data-qmodal-close="${cls}" aria-label="${closeLabel}">×</button>` +
    `</div>`
  return `<div class="${cls}" data-qmodal="${cls}">${triggerHtml}<div class="${cls}-backdrop" data-qmodal-backdrop="${cls}"${hidden}>${dialog}</div></div>`
}

/** The input block: a textarea, a select, a checkbox/radio, or the plain field. */
function renderInput(node: Node): string {
  const p = node.props
  const inputType = p.inputType ?? 'text'
  if (inputType === 'textarea') {
    return `${openTag('textarea', node, `${attr('name', p.name)}${attr('placeholder', p.placeholder)}`)}${escapeHtml(p.value ?? '')}</textarea>`
  }
  if (inputType === 'select') {
    const options = (p.options ?? [])
      .map((option) => {
        const selected = option === p.value ? ' selected' : ''
        return `<option value="${escapeAttr(option)}"${selected}>${escapeHtml(option)}</option>`
      })
      .join('')
    return `${openTag('select', node, attr('name', p.name))}${options}</select>`
  }
  if (inputType === 'checkbox' || inputType === 'radio') {
    const extra = `${attr('type', inputType)}${attr('name', p.name)}${attr('value', p.value)}${attr('checked', p.checked)}`
    return voidTag('input', node, extra)
  }
  return voidTag(
    'input',
    node,
    `${attr('type', inputType)}${attr('name', p.name)}${attr('placeholder', p.placeholder)}${attr('value', p.value)}`,
  )
}

export function renderHtml(
  node: Node,
  project?: Project,
  resolveLinks = false,
  assetUrl?: AssetUrlFn,
): string {
  const p = node.props

  switch (node.type) {
    case 'container':
    case 'flex':
    case 'grid':
      return `${openTag('div', node)}${renderChildren(node, project, resolveLinks, assetUrl)}</div>`
    case 'form':
      return `${openTag('form', node, `${attr('action', sanitizeHref(p.action ?? ''))}${attr('method', p.method ?? 'post')}`)}${renderChildren(node, project, resolveLinks, assetUrl)}</form>`
    case 'spacer':
      return openTag('div', node) + '</div>'
    case 'divider':
      return voidTag('hr', node)
    case 'heading': {
      const level = p.level && p.level >= 1 && p.level <= 6 ? p.level : 2
      const tag = `h${level}`
      return `${openTag(tag, node)}${escapeHtml(p.text ?? '')}</${tag}>`
    }
    case 'text':
      return `${openTag('p', node)}${escapeHtml(p.text ?? '')}</p>`
    case 'list': {
      const tag = p.ordered ? 'ol' : 'ul'
      const items = (p.items ?? []).map((item) => `<li>${escapeHtml(item)}</li>`).join('')
      return `${openTag(tag, node)}${items}</${tag}>`
    }
    case 'link': {
      const raw = resolveLinks && project ? resolveHref(project, p.href) : (p.href ?? '#')
      return `${openTag('a', node, `${attr('href', sanitizeHref(raw))}${attr('target', p.target)}${p.target === '_blank' ? ' rel="noopener noreferrer"' : ''}`)}${escapeHtml(p.text ?? '')}</a>`
    }
    case 'image': {
      const src = mediaSrc(project, p.src, assetUrl)
      return voidTag('img', node, `${src ? attr('src', src) : ''}${attr('alt', p.alt ?? '')}`)
    }
    case 'icon':
      return `${openTag('span', node, `${attr('role', 'img')}${attr('aria-label', p.label ?? '')}`)}${escapeHtml(p.text ?? '')}</span>`
    case 'video': {
      const src = mediaSrc(project, p.src, assetUrl)
      const poster = mediaSrc(project, p.poster, assetUrl)
      return `${openTag('video', node, `${src ? attr('src', src) : ''}${poster ? attr('poster', poster) : ''}${attr('controls', p.controls !== false)}${attr('autoplay', p.autoplay)}${attr('loop', p.loop)}`)}</video>`
    }
    case 'button':
      return `${openTag('button', node, attr('type', p.type ?? 'button'))}${escapeHtml(p.text ?? '')}</button>`
    case 'toggle': {
      const cls = classNameFor(node.id)
      if (!cls) return ''
      const extra = `${attr('checked', p.checked)}${attr('disabled', p.disabled)}`
      return `${openTag('label', node)}<input type="checkbox" class="${cls}-switch"${extra} /><span class="${cls}-text">${escapeHtml(p.text ?? '')}</span></label>`
    }
    case 'tabs':
      return renderTabs(node, project, resolveLinks, assetUrl)
    case 'carousel':
      return renderCarousel(node, project, resolveLinks, assetUrl)
    case 'modal':
      return renderModal(node, project, resolveLinks, assetUrl)
    case 'input':
      return renderInput(node)
  }
}

export function renderCss(project: Project): string {
  const fontFamily = sanitizeFontFamily(project.theme.fontFamily) || DEFAULT_THEME.fontFamily
  const backgroundColor =
    sanitizeCssValue('backgroundColor', project.theme.backgroundColor) ||
    DEFAULT_THEME.backgroundColor
  const textColor = sanitizeCssValue('color', project.theme.textColor) || DEFAULT_THEME.textColor
  const direction = project.theme.direction === 'ltr' ? 'ltr' : 'rtl'
  const lines: string[] = [
    `html, body { margin: 0; padding: 0; font-family: ${fontFamily}; background: ${backgroundColor}; color: ${textColor}; direction: ${direction}; }`,
    '*, *::before, *::after { box-sizing: border-box; }',
    'img, video { max-width: 100%; height: auto; }',
  ]

  const seen = new Set<string>()
  // values matching a declared custom property emit var(--color-*), so the
  // head declares exactly what the rules reference
  const colorVars = designColorVars(project.design)

  const walk = (node: Node) => {
    if (!seen.has(node.id)) {
      seen.add(node.id)
      const cls = classNameFor(node.id)
      const declarations = cls ? styleToDeclarations(node.style, colorVars) : ''
      if (cls && declarations) {
        lines.push(`.${cls} { ${declarations}; }`)
      }
      if (cls && node.type === 'toggle') lines.push(toggleCss(cls))
      if (cls && node.type === 'tabs') lines.push(tabsCss(cls, node.children.length))
      if (cls && node.type === 'modal') lines.push(modalCss(cls))
      if (cls && node.type === 'carousel') lines.push(carouselCss(cls))
    }
    for (const child of node.children) walk(child)
  }

  for (const page of project.pages) walk(page.root)
  const animationCss = renderAnimationCss(project)
  if (animationCss) lines.push(animationCss)
  return lines.join('\n')
}

export type PageHtmlMode = 'editor' | 'preview' | 'export'

type PageRuntimeFeatures = {
  scroll: boolean
  interactions: boolean
  modal: boolean
  carousel: boolean
}

type PageHtmlParts = {
  title: string
  body: string
  css: string
  designHead: string
  lang: 'ar' | 'en'
  direction: 'rtl' | 'ltr'
  runtime: PageRuntimeFeatures
}

export type PageHtmlVariants = {
  editor: string
  preview: string
}

function collectRuntimeFeatures(node: Node): PageRuntimeFeatures {
  const features: PageRuntimeFeatures = {
    scroll: false,
    interactions: false,
    modal: false,
    carousel: false,
  }
  const walk = (current: Node): void => {
    if (features.scroll && features.interactions && features.modal && features.carousel) return
    const animation = normalizeAnimation(current.animation)
    if (animation?.trigger === 'scroll') features.scroll = true
    if (Array.isArray(current.interactions) && current.interactions.length > 0) {
      features.interactions = true
    }
    if (current.type === 'modal') features.modal = true
    if (current.type === 'carousel') features.carousel = true
    for (const child of current.children) walk(child)
  }
  walk(node)
  return features
}

function pageRuntimeScript(runtime: PageRuntimeFeatures, mode: PageHtmlMode = 'export'): string {
  if (!runtime.scroll && !runtime.interactions && !runtime.modal && !runtime.carousel) return ''
  const parts = [
    runtime.scroll ? ANIMATION_SCRIPT_BODY : '',
    runtime.interactions ? INTERACTION_SCRIPT_BODY : '',
    mode !== 'editor' && runtime.modal ? MODAL_SCRIPT_BODY : '',
    mode !== 'editor' && runtime.carousel ? CAROUSEL_SCRIPT_BODY : '',
  ]
  const body = parts.filter(Boolean).join('\n')
  return body ? `<script>\n${body}</script>` : ''
}

export function pageRuntimeScriptCombos(): string[] {
  const parts = [
    ANIMATION_SCRIPT_BODY,
    INTERACTION_SCRIPT_BODY,
    MODAL_SCRIPT_BODY,
    CAROUSEL_SCRIPT_BODY,
  ]
  const combos: string[] = []
  for (let mask = 1; mask < 1 << parts.length; mask += 1) {
    const inner = parts.filter((_, i) => mask & (1 << i)).join('\n')
    combos.push(`\n${inner}`)
  }
  return combos
}

function composePageHtml(parts: PageHtmlParts, mode: PageHtmlMode): string {
  const frameScript = mode === 'editor' ? EDITOR_SCRIPT : mode === 'preview' ? PREVIEW_SCRIPT : ''
  const editorChrome =
    mode === 'editor'
      ? '\nhtml, body { user-select: none; -webkit-user-select: none; cursor: default; }'
      : ''
  const designHead = mode !== 'editor' ? parts.designHead : ''
  return `<!DOCTYPE html>
<html lang="${parts.lang}" dir="${parts.direction}">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${escapeHtml(parts.title)}</title>
<style>
${designHead}${parts.css}${editorChrome}
</style>
</head>
<body>
${parts.body}
${frameScript}
${pageRuntimeScript(parts.runtime, mode)}
</body>
</html>`
}

function createPageHtmlParts(
  project: Project,
  node: Node,
  page: Page | undefined,
  options: { body: string; css: string; designHead: string },
): PageHtmlParts {
  return {
    title: page?.name || project.name,
    body: options.body,
    css: options.css,
    designHead: options.designHead,
    lang: projectLang(project),
    direction: project.theme.direction,
    runtime: collectRuntimeFeatures(node),
  }
}

export function renderPageHtml(
  project: Project,
  node: Node,
  mode: PageHtmlMode = 'export',
  page?: Page,
  precomputedCss?: string,
): string {
  const parts = createPageHtmlParts(project, node, page, {
    body: renderHtml(node, project, mode === 'export'),
    css: precomputedCss ?? renderCss(project),
    designHead: mode !== 'editor' ? renderDesignHead(project) : '',
  })
  return composePageHtml(parts, mode)
}

export function renderPageHtmlVariants(
  project: Project,
  node: Node,
  page?: Page,
): PageHtmlVariants {
  const parts = createPageHtmlParts(project, node, page, {
    body: renderHtml(node, project, false),
    css: renderCss(project),
    designHead: renderDesignHead(project),
  })
  return {
    editor: composePageHtml(parts, 'editor'),
    preview: composePageHtml(parts, 'preview'),
  }
}

export function renderLinkedPageHtml(
  project: Project,
  page: Page,
  options: {
    stylesheetHref: string
    scriptHref?: string
    assetUrl?: AssetUrlFn
  },
): string {
  const title = page.name || project.name
  const script = options.scriptHref
    ? `<script src="${escapeAttr(options.scriptHref)}"></script>\n`
    : ''
  const designHead = renderDesignHead(project)
  // The linked page carries its css in an external stylesheet, so the design
  // head gets its own style element (empty for a default design, which keeps
  // the output byte-identical).
  const designStyle = designHead ? `<style>\n${designHead}</style>\n` : ''
  return `<!DOCTYPE html>
<html lang="${projectLang(project)}" dir="${project.theme.direction}">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${escapeHtml(title)}</title>
${designStyle}<link rel="stylesheet" href="${escapeAttr(options.stylesheetHref)}" />
</head>
<body>
${renderHtml(page.root, project, true, options.assetUrl)}
${script}</body>
</html>`
}

export { renderDesignHead } from './designHead.ts'
export { CANVAS_EDITOR_SCRIPT, CANVAS_PREVIEW_SCRIPT } from './canvasScripts.ts'

export type ExportedPage = {
  fileName: string
  html: string
}

export function renderExportedPages(project: Project): ExportedPage[] {
  // The stylesheet is identical for every page: walk the tree once instead of per page.
  const css = renderCss(project)
  return project.pages.map((page) => ({
    fileName: pageFileName(page),
    html: renderPageHtml(project, page.root, 'export', page, css),
  }))
}
