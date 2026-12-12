import {
  ANIMATION_SCRIPT_BODY,
  hasScrollAnimation,
  normalizeAnimation,
  renderAnimationCss,
} from './animation.ts'
import { hasInteractions, interactionAttr, INTERACTION_SCRIPT_BODY } from './interactions.ts'
import { hasModal, MODAL_SCRIPT_BODY } from './blockInteractions.ts'
import { hasCarousel, CAROUSEL_SCRIPT_BODY } from './blockInteractions.ts'
import { cssClassName, filterStyle, toKebabCase } from './cssWhitelist.ts'
import { parseAssetHref, resolveMediaSrc } from './assets.ts'
import { DEFAULT_LANGUAGE, DEFAULT_THEME } from './createProject.ts'
import { pageFileName, resolveHref } from './pages.ts'
import { sanitizeCssValue, sanitizeFontFamily, sanitizeHref, sanitizeMediaSrc } from './sanitize.ts'
import { carouselCss, modalCss, tabsCss, toggleCss } from './renderBlocks.ts'
import { translate } from './i18n.ts'
import { designColorVars, renderDesignHead } from './designHead.ts'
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

const POST_TO_PARENT = `  function postToParent(data) {
    var origin = window.location.origin;
    window.parent.postMessage(data, origin && origin !== 'null' ? origin : '*');
  }`

const MEASURE_HANDLER = `  var appliedPreviewProps = {};
  function measureReply(requestId, ok, rect, styles, doc) {
    postToParent({
      source: 'qitma-canvas',
      type: 'measure',
      requestId: requestId,
      ok: ok,
      rect: rect,
      styles: styles || {},
      doc: doc || null
    });
  }
  function styleSnapshot(el, props) {
    var out = {};
    if (!el || !props || !props.length) return out;
    var computed = getComputedStyle(el);
    for (var i = 0; i < props.length; i += 1) {
      out[props[i]] = computed.getPropertyValue(props[i]);
    }
    return out;
  }
  window.addEventListener('message', function (event) {
    var data = event.data;
    if (!data || data.source !== 'qitma-parent') return;
    if (data.type === 'preview-style') {
      var previewEl = document.querySelector('[data-qid="' + data.nodeId + '"]');
      if (previewEl && data.style) {
        for (var prop in data.style) {
          if (Object.prototype.hasOwnProperty.call(data.style, prop)) {
            previewEl.style[prop] = data.style[prop];
            appliedPreviewProps[prop] = true;
          }
        }
      }
      return;
    }
    if (data.type === 'preview-clear') {
      var clearEl = document.querySelector('[data-qid="' + data.nodeId + '"]');
      if (clearEl) {
        for (var applied in appliedPreviewProps) {
          clearEl.style[applied] = '';
        }
      }
      appliedPreviewProps = {};
      return;
    }
    if (data.type === 'measure-doc') {
      measureReply(
        data.requestId,
        true,
        null,
        {},
        {
          scrollHeight: document.documentElement.scrollHeight,
          bodyScrollHeight: document.body ? document.body.scrollHeight : 0
        }
      );
      return;
    }
    if (data.type === 'hit-test') {
      if (typeof data.requestId === 'string' && typeof data.x === 'number' && typeof data.y === 'number') {
        hitTestReply(data.requestId, data.x, data.y);
      }
      return;
    }
    if (data.type === 'scrub') {
      if (Array.isArray(data.nodes)) applyScrub(data.nodes);
      return;
    }
    if (data.type === 'scrub-clear') {
      clearScrub();
      return;
    }
    if (data.type !== 'measure' || !data.requestId || !data.nodeId) return;
    var el = document.querySelector('[data-qid="' + data.nodeId + '"]');
    if (!el) {
      measureReply(data.requestId, false, null, {}, null);
      return;
    }
    var box = el.getBoundingClientRect();
    measureReply(
      data.requestId,
      true,
      { top: box.top, left: box.left, width: box.width, height: box.height },
      styleSnapshot(el, data.styleProps),
      null
    );
  });`

const HIT_TEST_HANDLER = `  function hitTestReply(requestId, x, y) {
    var raw = document.elementFromPoint(x, y);
    var node = raw && raw.closest ? raw.closest('[data-qid]') : null;
    var empty = { source: 'qitma-canvas', type: 'hit-test', requestId: requestId, hit: null };
    if (!node) {
      postToParent(empty);
      return;
    }
    var id = node.getAttribute('data-qid');
    var qtype = node.getAttribute('data-qtype');
    var parent = node.parentElement ? node.parentElement.closest('[data-qid]') : null;
    var ps = parent ? getComputedStyle(parent) : null;
    var row = ps && (ps.flexDirection === 'row' || ps.flexDirection === 'row-reverse');
    var axis = ps && (ps.display === 'flex' || ps.display === 'inline-flex') && row ? 'horizontal' : 'vertical';
    var dir = ps ? ps.direction : getComputedStyle(node).direction;
    var box = node.getBoundingClientRect();
    var container = qtype === 'container' || qtype === 'flex' || qtype === 'grid' || qtype === 'form' || qtype === 'tabs' || qtype === 'modal' || qtype === 'carousel';
    postToParent({
      source: 'qitma-canvas',
      type: 'hit-test',
      requestId: requestId,
      hit: {
        nodeId: id,
        isContainer: container,
        rect: { top: box.top, left: box.left, width: box.width, height: box.height },
        axis: axis,
        rtl: dir !== 'ltr'
      }
    });
  }
  var appliedScrub = {};
  function applyScrub(entries) {
    appliedScrub = {};
    for (var i = 0; i < entries.length; i += 1) {
      var entry = entries[i];
      if (!entry || typeof entry.nodeId !== 'string') continue;
      var el = document.querySelector('[data-qid="' + entry.nodeId + '"]');
      if (!el) continue;
      var style = entry.style || {};
      var applied = {};
      for (var name in style) {
        if (Object.prototype.hasOwnProperty.call(style, name) && typeof style[name] === 'string') {
          el.style.setProperty(name, style[name], 'important');
          applied[name] = true;
        }
      }
      appliedScrub[entry.nodeId] = applied;
    }
  }
  function clearScrub() {
    for (var nodeId in appliedScrub) {
      if (!Object.prototype.hasOwnProperty.call(appliedScrub, nodeId)) continue;
      var el = document.querySelector('[data-qid="' + nodeId + '"]');
      if (!el) continue;
      var props = appliedScrub[nodeId];
      for (var name in props) {
        if (Object.prototype.hasOwnProperty.call(props, name)) el.style.removeProperty(name);
      }
    }
    appliedScrub = {};
  }`

const EDITOR_SCRIPT = `<script>
(function () {
${POST_TO_PARENT}
${MEASURE_HANDLER}
${HIT_TEST_HANDLER}
  document.documentElement.style.userSelect = 'none';
  document.documentElement.style.webkitUserSelect = 'none';
  document.addEventListener('click', function (event) {
    event.preventDefault();
    event.stopPropagation();
    var target = event.target;
    var link = target && target.closest ? target.closest('a[href]') : null;
    var href = link ? link.getAttribute('href') || '' : '';
    if (href.indexOf('page:') === 0) {
      postToParent({ source: 'qitma-canvas', type: 'navigate', pageId: href.slice(5) });
      return;
    }
    var el = target && target.closest ? target.closest('[data-qid]') : null;
    var id = el ? el.getAttribute('data-qid') : null;
    postToParent({ source: 'qitma-canvas', type: 'select', id: id });
  }, true);
  document.addEventListener('contextmenu', function (event) {
    event.preventDefault();
    event.stopPropagation();
    var target = event.target;
    var el = target && target.closest ? target.closest('[data-qid]') : null;
    var id = el ? el.getAttribute('data-qid') : null;
    postToParent({
      source: 'qitma-canvas',
      type: 'contextmenu',
      id: id,
      x: event.clientX,
      y: event.clientY
    });
  }, true);
  var lastHover;
  document.addEventListener('mousemove', function (event) {
    var target = event.target;
    var el = target && target.closest ? target.closest('[data-qid]') : null;
    var id = el ? el.getAttribute('data-qid') : null;
    if (id === lastHover) return;
    lastHover = id;
    postToParent({ source: 'qitma-canvas', type: 'hover', id: id });
  }, true);
  document.addEventListener('mouseleave', function () {
    if (lastHover == null) return;
    lastHover = null;
    postToParent({ source: 'qitma-canvas', type: 'hover', id: null });
  }, true);
  document.addEventListener('submit', function (event) { event.preventDefault(); }, true);
  function postAlt(active) {
    postToParent({ source: 'qitma-canvas', type: 'modifier', alt: active });
  }
  document.addEventListener('keydown', function (event) { postAlt(event.altKey); }, true);
  document.addEventListener('keyup', function (event) { postAlt(event.altKey); }, true);
  window.addEventListener('blur', function () { postAlt(false); });
})();
</script>`

const PREVIEW_SCRIPT = `<script>
(function () {
${POST_TO_PARENT}
  document.addEventListener('click', function (event) {
    var target = event.target;
    var link = target && target.closest ? target.closest('a[href]') : null;
    if (!link) return;
    var href = link.getAttribute('href') || '';
    if (href.indexOf('page:') !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    postToParent({ source: 'qitma-canvas', type: 'navigate', pageId: href.slice(5) });
  }, true);
  document.addEventListener('submit', function (event) { event.preventDefault(); }, true);
})();
</script>`

/** Exported for the CSP hash generator (scripts/generate-csp-hashes.mjs). */
export const CANVAS_EDITOR_SCRIPT: string = EDITOR_SCRIPT
/** Exported for the CSP hash generator (scripts/generate-csp-hashes.mjs). */
export const CANVAS_PREVIEW_SCRIPT: string = PREVIEW_SCRIPT

function pageRuntimeScript(node: Node, mode: PageHtmlMode = 'export'): string {
  const scroll = hasScrollAnimation(node)
  const ix = hasInteractions(node)
  const modal = hasModal(node)
  const carousel = hasCarousel(node)
  if (!scroll && !ix && !modal && !carousel) return ''
  const parts = [
    scroll ? ANIMATION_SCRIPT_BODY : '',
    ix ? INTERACTION_SCRIPT_BODY : '',
    mode !== 'editor' && modal ? MODAL_SCRIPT_BODY : '',
    mode !== 'editor' && carousel ? CAROUSEL_SCRIPT_BODY : '',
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

export type PageHtmlMode = 'editor' | 'preview' | 'export'

export function renderPageHtml(
  project: Project,
  node: Node,
  mode: PageHtmlMode = 'export',
  page?: Page,
  precomputedCss?: string,
): string {
  const title = page?.name || project.name
  const resolveLinks = mode === 'export'
  const frameScript = mode === 'editor' ? EDITOR_SCRIPT : mode === 'preview' ? PREVIEW_SCRIPT : ''
  const editorChrome =
    mode === 'editor'
      ? '\nhtml, body { user-select: none; -webkit-user-select: none; cursor: default; }'
      : ''
  const designHead = mode !== 'editor' ? renderDesignHead(project) : ''
  return `<!DOCTYPE html>
<html lang="${projectLang(project)}" dir="${project.theme.direction}">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${escapeHtml(title)}</title>
<style>
${designHead}${precomputedCss ?? renderCss(project)}${editorChrome}
</style>
</head>
<body>
${renderHtml(node, project, resolveLinks)}
${frameScript}
${pageRuntimeScript(node, mode)}
</body>
</html>`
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
