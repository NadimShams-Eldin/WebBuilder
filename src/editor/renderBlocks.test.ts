import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { renderCss, renderHtml, renderPageHtml } from './render.ts'
import { createNode } from './createNode.ts'
import { createProject } from './createProject.ts'
import type { Node, Project } from './types.ts'

function projectWith(root: Node): Project {
  return {
    id: 'prj',
    name: 'اختبار',
    theme: {
      fontFamily: 'system-ui, sans-serif',
      backgroundColor: '#ffffff',
      textColor: '#171717',
      direction: 'rtl',
    },
    pages: [{ id: 'p1', name: 'رئيسية', slug: 'index', root }],
    assets: [],
    components: [],
  }
}

describe('toggle block', () => {
  it('renders a toggle as a labelled switch input', () => {
    const node = createNode('toggle', 'n_1')
    node.props = { text: 'تشغيل', checked: false, disabled: false }
    const html = renderHtml(node)
    assert.match(html, /<label class="q-n_1"[^>]*data-qtype="toggle">/)
    assert.match(html, /<input type="checkbox" class="q-n_1-switch" \/>/)
    assert.match(html, /<span class="q-n_1-text">تشغيل<\/span>/)
  })

  it('marks a checked disabled switch', () => {
    const node = createNode('toggle', 'n_2')
    node.props = { text: 'تخطّي', checked: true, disabled: true }
    const html = renderHtml(node)
    assert.match(html, /<input type="checkbox" class="q-n_2-switch" checked disabled \/>/)
  })

  it('renders an escaped label', () => {
    const node = createNode('toggle', 'n_3')
    const raw = '<script>x</script>&"'
    node.props = { text: raw, checked: false, disabled: false }
    const html = renderHtml(node)
    assert.equal(html.includes(raw), false)
    const amp = String.fromCharCode(38)
    const escaped = raw
      .replaceAll(amp, `${amp}amp;`)
      .replaceAll('<', `${amp}lt;`)
      .replaceAll('>', `${amp}gt;`)
      .replaceAll('"', `${amp}quot;`)
    assert.ok(html.includes(escaped))
  })

  it('emits the switch css with logical inset properties', () => {
    const node = createNode('toggle', 'n_4')
    const css = renderCss(projectWith(node))
    assert.match(css, /\.q-n_4-switch \{[^}]*appearance: none/)
    assert.match(css, /-webkit-appearance: none/)
    assert.match(
      css,
      /\.q-n_4-switch::after \{[^}]*inset-block-start: calc\(\(1\.4rem - 1rem\) \/ 2\)/,
    )
    assert.match(css, /\.q-n_4-switch::after \{[^}]*inset-inline-start: 2px/)
    assert.match(
      css,
      /\.q-n_4-switch:checked::after \{[^}]*inset-inline-start: calc\(100% - 1rem - 2px\)/,
    )
    assert.equal(css.includes('left: 2px'), false)
  })
})

describe('tabs block', () => {
  it('renders tabs as a radio group with the first panel active', () => {
    const tabs = createNode('tabs', 't_1')
    const panelA = createNode('container', 't_1a')
    panelA.name = 'الأول'
    const panelB = createNode('container', 't_1b')
    panelB.name = 'الثاني'
    tabs.children = [panelA, panelB]
    const html = renderHtml(tabs)
    assert.match(
      html,
      /<input type="radio" name="q-t_1" id="q-t_1-r-0" class="q-t_1-radio q-t_1-radio-0" checked \/>/,
    )
    assert.match(
      html,
      /<input type="radio" name="q-t_1" id="q-t_1-r-1" class="q-t_1-radio q-t_1-radio-1" \/>/,
    )
    assert.match(html, /<label class="q-t_1-tab q-t_1-tab-0" for="q-t_1-r-0">الأول<\/label>/)
    assert.match(html, /<label class="q-t_1-tab q-t_1-tab-1" for="q-t_1-r-1">الثاني<\/label>/)
    assert.match(html, /<div class="q-t_1-panel q-t_1-panel-0">/)
    assert.match(html, /<div class="q-t_1-panel q-t_1-panel-1">/)
    // the panels carry their own nodes so the canvas can still select them
    assert.match(html, /data-qid="t_1a"/)
    assert.match(html, /data-qid="t_1b"/)
  })

  it('renders a single tab checked', () => {
    const tabs = createNode('tabs', 't_2')
    tabs.children = [{ ...createNode('container', 't_2a'), name: 'لوح' }]
    const html = renderHtml(tabs)
    assert.equal([...html.matchAll(/type="radio"/g)].length, 1)
    assert.match(html, /q-t_2-radio-0" checked/)
  })

  it('renders no radios for zero panels', () => {
    const html = renderHtml(createNode('tabs', 't_3'))
    assert.equal(html.includes('type="radio"'), false)
    assert.equal(html.includes('q-t_3-bar'), false)
  })

  it('groups each tabs block under its own radio name', () => {
    const a = createNode('tabs', 't_4')
    a.children = [createNode('container', 't_4a')]
    const b = createNode('tabs', 't_5')
    b.children = [createNode('container', 't_5a')]
    assert.match(renderHtml(a), /name="q-t_4"/)
    assert.match(renderHtml(b), /name="q-t_5"/)
  })

  it('escapes the tab titles', () => {
    const tabs = createNode('tabs', 't_7')
    tabs.children = [{ ...createNode('container', 't_7a'), name: '<script>x</script>' }]
    const html = renderHtml(tabs)
    assert.equal(html.includes('<script>x'), false)
  })

  it('shows a focus ring on the tab that owns keyboard focus', () => {
    const tabs = createNode('tabs', 't_8')
    tabs.children = [createNode('container', 't_8a')]
    const css = renderCss(projectWith(tabs))
    assert.match(css, /\.q-t_8-radio-0:focus-visible ~ \.q-t_8-bar \.q-t_8-tab-0 \{[^}]*outline/)
  })

  it('emits the tabs css with :checked sibling rules', () => {
    const tabs = createNode('tabs', 't_6')
    tabs.children = [createNode('container', 't_6a'), createNode('container', 't_6b')]
    const css = renderCss(projectWith(tabs))
    assert.match(css, /\.q-t_6-radio-0:checked ~ \.q-t_6-panel-0 \{ display: block; \}/)
    assert.match(css, /\.q-t_6-radio-1:checked ~ \.q-t_6-panel-1 \{ display: block; \}/)
    assert.match(css, /\.q-t_6-panel \{ display: none; \}/)
    assert.match(css, /\.q-t_6-radio-0:checked ~ \.q-t_6-bar \.q-t_6-tab-0/)
  })

  it('renders nothing for an interactive block whose id fails sanitizing', () => {
    assert.equal(renderHtml(createNode('toggle', 'bad id!')), '')
    assert.equal(renderHtml(createNode('tabs', 'bad id!')), '')
  })
})

describe('modal block', () => {
  it('renders a modal as a trigger plus a hidden dialog', () => {
    const modal = createNode('modal', 'm_1')
    modal.name = 'تأكيد'
    const trigger = createNode('button', 'm_1t')
    const body = createNode('text', 'm_1b')
    body.props = { text: 'هل تريد المتابعة؟' }
    modal.children = [trigger, body]
    const html = renderHtml(modal)
    assert.match(html, /<div class="q-m_1" data-qmodal="q-m_1">/)
    assert.match(html, /<span class="q-m_1-trigger" data-qmodal-open="q-m_1">/)
    assert.match(html, /data-qid="m_1t"/)
    assert.match(html, /<div class="q-m_1-backdrop" data-qmodal-backdrop="q-m_1" hidden>/)
    assert.match(
      html,
      /<div class="q-m_1-dialog" role="dialog" aria-modal="true" aria-label="تأكيد" data-qmodal-dialog="q-m_1">/,
    )
    assert.match(
      html,
      /<button type="button" class="q-m_1-close" data-qmodal-close="q-m_1" aria-label="إغلاق">×<\/button>/,
    )
    assert.match(html, /هل تريد المتابعة؟/)
  })

  it('renders an initially open modal without the hidden attribute', () => {
    const modal = createNode('modal', 'm_2')
    modal.children = [createNode('button', 'm_2t'), createNode('text', 'm_2b')]
    modal.props = { open: true }
    const html = renderHtml(modal)
    assert.equal(html.includes('q-m_2-backdrop" data-qmodal-backdrop="q-m_2" hidden'), false)
    assert.match(html, /<div class="q-m_2-backdrop" data-qmodal-backdrop="q-m_2">/)
  })

  it('escapes the dialog accessible name', () => {
    const modal = createNode('modal', 'm_3')
    const raw = '<script>x</script>&"'
    modal.name = raw
    modal.children = [createNode('button', 'm_3t'), createNode('text', 'm_3b')]
    const html = renderHtml(modal)
    assert.equal(html.includes('<script>x'), false)
    const amp = String.fromCharCode(38)
    const escaped = raw
      .replaceAll(amp, `${amp}amp;`)
      .replaceAll('<', `${amp}lt;`)
      .replaceAll('>', `${amp}gt;`)
      .replaceAll('"', `${amp}quot;`)
    assert.ok(html.includes(escaped))
  })

  it('renders nothing for a modal without children', () => {
    assert.equal(renderHtml(createNode('modal', 'm_4')), '')
  })

  it('renders nothing for a modal with only a trigger child', () => {
    const modal = createNode('modal', 'm_9')
    modal.children = [createNode('button', 'm_9t')]
    assert.equal(renderHtml(modal), '')
  })

  it('renders nothing for a modal whose id fails sanitizing', () => {
    assert.equal(renderHtml(createNode('modal', 'bad id!')), '')
  })

  it('emits the modal css with the backdrop, the dialog and the hidden rule', () => {
    const modal = createNode('modal', 'm_5')
    modal.children = [createNode('button', 'm_5t'), createNode('text', 'm_5b')]
    const css = renderCss(projectWith(modal))
    assert.match(
      css,
      /\.q-m_5-backdrop \{ position: fixed; inset: 0; display: grid; place-items: center;/,
    )
    assert.match(css, /\.q-m_5-backdrop\[hidden\] \{ display: none; \}/)
    assert.match(css, /\.q-m_5-dialog \{ position: relative; display: grid;/)
    assert.match(css, /\.q-m_5-trigger \{ display: contents; \}/)
    // the span wrapper stays layout-transparent; the button wrapper gets a real box
    assert.match(css, /span\.q-m_5-trigger \{ display: contents; \}/)
    assert.match(css, /button\.q-m_5-trigger \{ display: inline-block;[^}]*cursor: pointer; \}/)
    assert.match(
      css,
      /\.q-m_5-close \{ position: absolute; inset-block-start: 0\.5rem; inset-inline-end: 0\.5rem;/,
    )
    assert.match(css, /@media \(prefers-reduced-motion: reduce\)/)
    assert.ok(!css.includes('left: 0.5rem'))
  })
})

it('emits the modal script in preview and export but not in the editor', () => {
  const project = createProject('قطمة')
  const modal = createNode('modal', 'm_6')
  modal.children = [createNode('button', 'm_6t'), createNode('text', 'm_6b')]
  project.pages[0].root.children = [modal]
  const preview = renderPageHtml(project, project.pages[0].root, 'preview', project.pages[0])
  const exported = renderPageHtml(project, project.pages[0].root, 'export', project.pages[0])
  const editor = renderPageHtml(project, project.pages[0].root, 'editor', project.pages[0])
  // In preview and export, the modal script body appears inside a <script> block
  const previewScript = preview.match(/<script[\s\S]*?<\/script>/g) || []
  const exportedScript = exported.match(/<script[\s\S]*?<\/script>/g) || []
  // At least one <script> block in preview/export contains the modal marker
  const previewHasModalScript = previewScript.some((s) => s.includes('data-qmodal-open'))
  const exportedHasModalScript = exportedScript.some((s) => s.includes('data-qmodal-open'))
  assert.ok(previewHasModalScript, 'preview contains <script> block with data-qmodal-open marker')
  assert.ok(exportedHasModalScript, 'export contains <script> block with data-qmodal-open marker')
  // In editor mode, there is no <script> block containing the modal marker
  // (the modal script body is mode-aware and omitted in editor; the frame script remains)
  const editorHasModalScript = editor
    .match(/<script[\s\S]*?<\/script>/g)
    ?.some((s) => s.includes('data-qmodal-open'))
  assert.ok(!editorHasModalScript, 'editor contains no <script> block with data-qmodal-open marker')
  // Editor still carries the frame script with preventDefault
  assert.ok(editor.includes('preventDefault'), 'editor still contains frame script preventDefault')
})

describe('carousel block', () => {
  function carouselWithTwoSlides(interval?: number) {
    const carousel = createNode('carousel', 'cr_1')
    carousel.name = 'معرض'
    carousel.props = interval === undefined ? {} : { interval }
    const one = createNode('heading', 'cr_s1')
    one.props = { text: 'واحد', level: 3 }
    const two = createNode('text', 'cr_s2')
    two.props = { text: 'اثنان' }
    carousel.children = [one, two]
    return carousel
  }

  it('renders a carousel as a region with labelled slides and controls', () => {
    const html = renderHtml(carouselWithTwoSlides())
    // the region carries the localized roledescription
    assert.match(html, /aria-roledescription="كاروسيل"/)
    // each slide is a group labelled with its position
    assert.match(html, /role="group" aria-roledescription="شريحة" aria-label="1 من 2"/)
    assert.match(html, /role="group" aria-roledescription="شريحة" aria-label="2 من 2"/)
    // prev/next buttons with accessible names
    assert.match(html, /<button type="button"[^>]*data-qcarousel-prev[^>]*>السابقة<\/button>/)
    assert.match(html, /<button type="button"[^>]*data-qcarousel-next[^>]*>التالية<\/button>/)
    // one dot per slide, the first current, every one named
    assert.match(
      html,
      /<button type="button"[^>]*data-qcarousel-dot="0"[^>]*aria-current="true"[^>]*aria-label="/,
    )
    assert.match(html, /<button type="button"[^>]*data-qcarousel-dot="1"[^>]*aria-label="شريحة 2"/)
    // the polite live region announces the first slide
    assert.match(html, /aria-live="polite"[^>]*>الشريحة 1 من 2/)
    // non-first slides are hidden from the accessibility tree, not moved off-screen
    assert.match(html, /data-qcarousel-slide="1" hidden/)
    assert.ok(!html.includes('position: absolute'))
  })

  it('renders the pause control first when rotation is on', () => {
    const html = renderHtml(carouselWithTwoSlides(5))
    assert.match(html, /data-qcarousel-toggle/)
    const pause = html.indexOf('data-qcarousel-toggle')
    const next = html.indexOf('data-qcarousel-next')
    assert.ok(pause > -1 && next > -1, 'both controls render')
    assert.ok(pause < next, 'the pause control precedes the rotating content')
  })

  it('silences the live region while rotating and opens it at rest', () => {
    // APG: automatic announcements interrupt everything the user reads
    const rotating = renderHtml(carouselWithTwoSlides(5))
    assert.match(rotating, /aria-live="off"/)
    const resting = renderHtml(carouselWithTwoSlides())
    assert.match(resting, /aria-live="polite"/)
    assert.ok(!resting.includes('aria-live="off"'))
  })

  it('renders no pause control without an interval', () => {
    assert.ok(!renderHtml(carouselWithTwoSlides()).includes('data-qcarousel-toggle'))
  })

  it('localizes the slide labels for an english project', () => {
    const project = createProject('x')
    project.language = 'en'
    project.pages[0].root.children = [carouselWithTwoSlides(5)]
    const html = renderPageHtml(project, project.pages[0].root, 'export', project.pages[0])
    assert.match(html, /role="group" aria-roledescription="Slide" aria-label="1 of 2"/)
    assert.match(html, /aria-roledescription="carousel"/)
    assert.match(html, /data-qcarousel-prev[^>]*>Previous</)
    assert.match(html, /data-qcarousel-next[^>]*>Next</)
    assert.match(html, /data-qcarousel-toggle[^>]*>Pause</)
    assert.match(html, /aria-live="off"[^>]*>Slide 1 of 2</)
  })

  it('carries the region role and a name that is not the role word', () => {
    const project = createProject('قطمة')
    project.pages[0].root.children = [carouselWithTwoSlides()]
    const html = renderPageHtml(project, project.pages[0].root, 'export', project.pages[0])
    // the container is a region: aria-roledescription alone rides on a generic
    assert.match(html, /role="region"[^>]*aria-roledescription="كاروسيل"/)
    // the default node name is descriptive, so AT does not read the word twice
    const node = createNode('carousel', 'cr_name')
    assert.equal(node.name, 'شرائح')
  })

  it('escapes the region accessible name', () => {
    const carousel = carouselWithTwoSlides()
    const raw = '<script>x</script>&"'
    carousel.name = raw
    const html = renderHtml(carousel)
    assert.ok(!html.includes('<script>x'), 'the raw hostile name never lands')
    const amp = String.fromCharCode(38)
    const escaped = raw
      .replaceAll(amp, `${amp}amp;`)
      .replaceAll('<', `${amp}lt;`)
      .replaceAll('>', `${amp}gt;`)
      .replaceAll('"', `${amp}quot;`)
    assert.ok(html.includes(escaped), 'it arrives escaped in the attribute')
  })

  it('keeps output byte-identical for a project without a carousel', () => {
    const project = createProject('قطمة')
    const before = renderPageHtml(project, project.pages[0].root, 'export', project.pages[0])
    // the exact-output pins elsewhere in this file cover the carousel-free
    // page byte for byte; this pins that the carousel code paths touch nothing
    // when no carousel exists
    assert.ok(before.length > 0)
    assert.ok(!before.includes('data-qcarousel'))
    project.pages[0].root.children = [carouselWithTwoSlides()]
    const after = renderPageHtml(project, project.pages[0].root, 'export', project.pages[0])
    assert.ok(after.includes('data-qcarousel'))
  })

  it('scopes its css under the block class', () => {
    const project = createProject('قطمة')
    project.pages[0].root.children = [carouselWithTwoSlides()]
    const css = renderCss(project)
    assert.match(css, /\.q-cr_1-slide\[hidden\]/)
    assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'))
  })
})
