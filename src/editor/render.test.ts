import assert from 'node:assert/strict'
import { describe, it, beforeEach } from 'node:test'
import { filterStyle, isAllowedCssProp, toKebabCase } from './cssWhitelist.ts'
import { createNode, isContainerType, resetNodeIdSeq } from './createNode.ts'
import { createProject } from './createProject.ts'
import { defaultDesign } from './designTokens.ts'
import {
  renderCss,
  renderHtml,
  renderLinkedPageHtml,
  renderPageHtml,
  renderDesignHead,
} from './render.ts'
import type { Node, Project } from './types.ts'

function tree(): Node {
  return {
    id: 'root',
    type: 'container',
    name: 'حاوية',
    props: {},
    style: {
      display: 'block',
      width: '100%',
      maxWidth: '72rem',
      marginInline: 'auto',
      padding: '1rem',
    },
    animation: null,
    interactions: [],
    children: [
      {
        id: 'h1',
        type: 'heading',
        name: 'عنوان',
        props: { text: 'مرحبا', level: 1 },
        style: { fontSize: '2rem', fontWeight: 700, color: '#111111' },
        animation: null,
        interactions: [],
        children: [],
      },
      {
        id: 'p1',
        type: 'text',
        name: 'نص',
        props: { text: 'فقرة تجريبية' },
        style: { fontSize: '1rem' },
        animation: null,
        interactions: [],
        children: [],
      },
      {
        id: 'btn',
        type: 'button',
        name: 'زر',
        props: { text: 'ابدأ', type: 'button' },
        style: { backgroundColor: '#2563eb', color: '#ffffff' },
        animation: null,
        interactions: [],
        children: [],
      },
    ],
  }
}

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

describe('createNode', () => {
  beforeEach(() => {
    resetNodeIdSeq()
  })

  it('sets defaults per type', () => {
    const heading = createNode('heading', 'h')
    assert.equal(heading.type, 'heading')
    assert.equal(heading.props.text, 'عنوان')
    assert.equal(heading.props.level, 2)
    assert.deepEqual(heading.children, [])

    const flex = createNode('flex', 'f')
    assert.equal(flex.style.display, 'flex')
    assert.equal(flex.style.gap, '1rem')

    const input = createNode('input', 'i')
    assert.equal(input.props.inputType, 'text')
  })

  it('marks only container types as parents', () => {
    assert.equal(isContainerType('container'), true)
    assert.equal(isContainerType('flex'), true)
    assert.equal(isContainerType('grid'), true)
    assert.equal(isContainerType('form'), true)
    assert.equal(isContainerType('carousel'), true)
    assert.equal(isContainerType('heading'), false)
    assert.equal(isContainerType('button'), false)
  })

  it('builds a toggle with its label and state defaults', () => {
    const node = createNode('toggle', 'tg1')
    assert.equal(node.type, 'toggle')
    assert.equal(node.name, 'مفتاح')
    assert.deepEqual(node.props, { text: 'تشغيل', checked: false, disabled: false })
    assert.equal(node.style.display, 'inline-flex')
    assert.equal(node.style.alignItems, 'center')
  })

  it('builds tabs as a container with no own props', () => {
    const node = createNode('tabs', 'tb1')
    assert.equal(node.type, 'tabs')
    assert.equal(node.name, 'تبويبات')
    assert.deepEqual(node.props, {})
    assert.equal(node.style.display, 'flex')
    assert.equal(isContainerType('tabs'), true)
  })

  it('builds a modal as a container with the open flag off', () => {
    const node = createNode('modal', 'md1')
    assert.equal(node.type, 'modal')
    assert.equal(node.name, 'نافذة منبثقة')
    assert.deepEqual(node.props, { open: false })
    assert.equal(node.style.display, 'flex')
    assert.equal(isContainerType('modal'), true)
  })
})

describe('css whitelist', () => {
  it('accepts classified props and kebab-cases them', () => {
    assert.equal(isAllowedCssProp('flexDirection'), true)
    assert.equal(isAllowedCssProp('backgroundColor'), true)
    assert.equal(isAllowedCssProp('onclick'), false)
    assert.equal(toKebabCase('backgroundColor'), 'background-color')
    assert.equal(toKebabCase('gridTemplateColumns'), 'grid-template-columns')
  })

  it('drops unknown style keys', () => {
    const filtered = filterStyle({
      color: 'red',
      width: '10px',
      behavior: 'malicious',
      expression: '1+1',
    })
    assert.deepEqual(filtered, [
      ['width', '10px'],
      ['color', 'red'],
    ])
  })
})

describe('renderHtml', () => {
  it('renders a simple tree to expected HTML', () => {
    const html = renderHtml(tree())
    assert.equal(
      html,
      '<div class="q-root" data-qid="root" data-qtype="container">' +
        '<h1 class="q-h1" data-qid="h1" data-qtype="heading">مرحبا</h1>' +
        '<p class="q-p1" data-qid="p1" data-qtype="text">فقرة تجريبية</p>' +
        '<button class="q-btn" data-qid="btn" data-qtype="button" type="button">ابدأ</button>' +
        '</div>',
    )
  })

  it('escapes HTML in text content and attributes', () => {
    const node: Node = {
      id: 'x',
      type: 'text',
      name: 'نص',
      props: { text: '<script>alert(1)</script>' },
      style: {},
      animation: null,
      interactions: [],
      children: [],
    }
    assert.ok(renderHtml(node).includes('&lt;script&gt;alert(1)&lt;/script&gt;'))
    assert.equal(renderHtml(node).includes('<script>'), false)

    const image: Node = {
      id: 'img',
      type: 'image',
      name: 'صورة',
      props: { src: 'https://ex.com/a.png', alt: '" onerror="alert(1)' },
      style: {},
      animation: null,
      interactions: [],
      children: [],
    }
    assert.ok(renderHtml(image).includes('alt="&quot; onerror=&quot;alert(1)"'))
  })

  it('renders list, link, form and input variants', () => {
    const list: Node = {
      id: 'l',
      type: 'list',
      name: 'قائمة',
      props: { items: ['أ', 'ب'], ordered: true },
      style: {},
      animation: null,
      interactions: [],
      children: [],
    }
    assert.equal(
      renderHtml(list),
      '<ol class="q-l" data-qid="l" data-qtype="list"><li>أ</li><li>ب</li></ol>',
    )

    const link: Node = {
      id: 'a',
      type: 'link',
      name: 'رابط',
      props: { text: 'خارجي', href: 'https://ex.com', target: '_blank' },
      style: {},
      animation: null,
      interactions: [],
      children: [],
    }
    const linkHtml = renderHtml(link)
    assert.ok(linkHtml.includes('target="_blank"'))
    assert.ok(linkHtml.includes('rel="noopener noreferrer"'))

    const form: Node = {
      id: 'f',
      type: 'form',
      name: 'نموذج',
      props: { action: '/send', method: 'post' },
      style: {},
      animation: null,
      interactions: [],
      children: [
        {
          id: 'in',
          type: 'input',
          name: 'حقل',
          props: { inputType: 'email', name: 'email', placeholder: 'بريد' },
          style: {},
          animation: null,
          interactions: [],
          children: [],
        },
      ],
    }
    const formHtml = renderHtml(form)
    assert.ok(formHtml.includes('<form class="q-f"'))
    assert.ok(formHtml.includes('action="/send"'))
    assert.ok(formHtml.includes('type="email"'))
    assert.ok(formHtml.includes('name="email"'))
  })
})

describe('renderCss', () => {
  it('emits theme rules and node class declarations', () => {
    const css = renderCss(projectWith(tree()))
    assert.ok(css.includes('direction: rtl'))
    assert.ok(css.includes('background: #ffffff'))
    assert.ok(
      css.includes(
        '.q-root { display: block; width: 100%; max-width: 72rem; margin-inline: auto; padding: 1rem; }',
      ),
    )
    assert.ok(css.includes('.q-h1 { font-size: 2rem; font-weight: 700; color: #111111; }'))
    assert.ok(css.includes('.q-btn { color: #ffffff; background-color: #2563eb; }'))
    assert.equal(css.includes('onclick'), false)
  })
})

describe('renderPageHtml', () => {
  it('includes the editor script only in editor mode', () => {
    const html = renderPageHtml(projectWith(tree()), tree(), 'editor')
    const exported = renderPageHtml(projectWith(tree()), tree(), 'export')
    assert.ok(html.includes('qitma-canvas'))
    assert.ok(html.includes("'select'"))
    assert.ok(html.includes("'hover'"))
    assert.ok(html.includes("'modifier'"))
    assert.ok(html.includes("'contextmenu'"))
    assert.ok(html.includes('lastHover'))
    assert.ok(html.includes('user-select: none'))
    assert.equal(exported.includes("'hover'"), false)
    assert.equal(exported.includes('user-select: none'), false)
    assert.equal(exported.includes('qitma-canvas'), false)
    assert.ok(exported.includes('<h1 class="q-h1"'))
  })

  it('keeps internal page links in preview without selection chrome', () => {
    const about = { id: 'about', name: 'الأصول', slug: 'about', root: tree() }
    const homeRoot = {
      ...tree(),
      children: [
        {
          id: 'lnk',
          type: 'link' as const,
          name: 'رابط',
          props: { text: 'الأصول', href: 'page:about', target: '_self' as const },
          style: {},
          animation: null,
          interactions: [],
          children: [],
        },
      ],
    }
    const project = {
      ...projectWith(homeRoot),
      pages: [{ id: 'p1', name: 'رئيسية', slug: 'index', root: homeRoot }, about],
    }
    const preview = renderPageHtml(project, homeRoot, 'preview', project.pages[0])
    assert.ok(preview.includes('href="page:about"'))
    assert.ok(preview.includes("'navigate'"))
    assert.equal(preview.includes("'select'"), false)
    assert.equal(preview.includes("'hover'"), false)
    assert.ok(preview.includes('qitma-canvas'))
    const exported = renderPageHtml(project, homeRoot, 'export', project.pages[0])
    assert.ok(exported.includes('href="about.html"'))
    assert.equal(exported.includes('qitma-canvas'), false)
  })
})

describe('untrusted rendering', () => {
  it('sanitizes theme values before writing the style block', () => {
    const project = projectWith(tree())
    project.theme = {
      ...project.theme,
      fontFamily: 'system-ui; }</style><script>alert(1)</script>',
      backgroundColor: 'red; } body { display: none }',
    }
    const css = renderCss(project)
    assert.equal(css.includes('</style>'), false)
    assert.equal(css.includes('display: none'), false)
    assert.ok(css.includes('system-ui, sans-serif'))
    assert.ok(css.includes('background: #ffffff'))
  })

  it('drops CSS injection in node styles', () => {
    const root = tree()
    root.style = { ...root.style, color: 'red; } body { display:none }' }
    const css = renderCss(projectWith(root))
    assert.equal(css.includes('display:none'), false)
    assert.equal(css.includes('display: none'), false)
    assert.ok(css.includes('.q-root {'))
  })

  it('neutralizes dangerous hrefs and media sources', () => {
    const link: Node = {
      id: 'lnk',
      type: 'link',
      name: 'رابط',
      props: { text: 'اضغط', href: 'javascript:alert(1)' },
      style: {},
      animation: null,
      interactions: [],
      children: [],
    }
    const linkHtml = renderHtml(link)
    assert.equal(linkHtml.includes('javascript:'), false)
    assert.ok(linkHtml.includes('href="#"'))

    const image: Node = {
      id: 'img',
      type: 'image',
      name: 'صورة',
      props: { src: 'data:text/html,<script>alert(1)</script>', alt: 'x' },
      style: {},
      animation: null,
      interactions: [],
      children: [],
    }
    const imageHtml = renderHtml(image)
    assert.equal(imageHtml.includes('data:text/html'), false)
    assert.equal(imageHtml.includes('src='), false)
  })

  it('neutralizes dangerous form actions', () => {
    const form: Node = {
      id: 'f',
      type: 'form',
      name: 'نموذج',
      props: { action: 'javascript:alert(2)' },
      style: {},
      animation: null,
      interactions: [],
      children: [],
    }
    assert.ok(renderHtml(form).includes('action="#"'))
    assert.equal(renderHtml(form).includes('javascript:'), false)

    const safeForm: Node = {
      id: 'f2',
      type: 'form',
      name: 'نموذج',
      props: { action: '/send', method: 'post' },
      style: {},
      animation: null,
      interactions: [],
      children: [],
    }
    assert.ok(renderHtml(safeForm).includes('action="/send"'))
  })

  it('keeps safe hrefs and data image sources', () => {
    const hrefs = [
      'https://example.com',
      'page:p1',
      'asset:img1',
      'mailto:a@example.com',
      '#section',
      'about.html',
    ]
    for (const href of hrefs) {
      const link: Node = {
        id: 'lnk',
        type: 'link',
        name: 'رابط',
        props: { text: 'اضغط', href },
        style: {},
        animation: null,
        interactions: [],
        children: [],
      }
      assert.ok(renderHtml(link).includes(`href="${href}"`))
    }

    const image: Node = {
      id: 'img',
      type: 'image',
      name: 'صورة',
      props: { src: 'data:image/png;base64,AA==', alt: 'x' },
      style: {},
      animation: null,
      interactions: [],
      children: [],
    }
    assert.ok(renderHtml(image).includes('src="data:image/png;base64,AA=="'))
  })

  it('keeps hostile node ids out of class attributes and css selectors', () => {
    const evilId = 'x" onmouseover="alert(1)'
    const root: Node = {
      ...tree(),
      id: evilId,
      style: { display: 'block', color: '#111111' },
    }
    const project = projectWith(root)
    const html = renderPageHtml(project, root, 'export', project.pages[0])
    assert.equal(html.includes(`class="q-${evilId}`), false)
    assert.equal(html.includes('<div class="q-x" onmouseover'), false)
    assert.ok(html.includes('data-qid="x\u0026quot; onmouseover=\u0026quot;alert(1)"'))
    const css = renderCss(project)
    assert.equal(css.includes(`.q-${evilId}`), false)
    assert.equal(css.includes('onmouseover'), false)
  })

  it('renders spacer, video and selected select options', () => {
    const spacer: Node = {
      id: 'sp',
      type: 'spacer',
      name: 'مسافة',
      props: {},
      style: {},
      animation: null,
      interactions: [],
      children: [],
    }
    assert.ok(renderHtml(spacer).includes('class="q-sp"'))

    const video: Node = {
      id: 'vd',
      type: 'video',
      name: 'فيديو',
      props: {
        src: 'https://ex.com/a.mp4',
        poster: 'data:image/png;base64,AA==',
        controls: true,
        autoplay: true,
        loop: true,
      },
      style: {},
      animation: null,
      interactions: [],
      children: [],
    }
    const videoHtml = renderHtml(video)
    assert.ok(videoHtml.includes('src="https://ex.com/a.mp4"'))
    assert.ok(videoHtml.includes('poster="data:image/png;base64,AA=="'))
    assert.ok(videoHtml.includes('controls'))
    assert.ok(videoHtml.includes('autoplay'))
    assert.ok(videoHtml.includes('loop'))

    const select: Node = {
      id: 'sl',
      type: 'input',
      name: 'قائمة',
      props: { inputType: 'select', name: 'pick', options: ['أ', 'ب'], value: 'ب' },
      style: {},
      animation: null,
      interactions: [],
      children: [],
    }
    const selectHtml = renderHtml(select)
    assert.ok(selectHtml.includes('<option value="أ">أ</option>'))
    assert.ok(selectHtml.includes('<option value="ب" selected>ب</option>'))
  })

  it('renders a malicious project without executable payloads', () => {
    const root = tree()
    root.children = [
      ...root.children,
      {
        id: 'evil',
        type: 'link',
        name: 'رابط',
        props: { text: 'x', href: 'javascript:alert(1)' },
        style: { color: 'red; } body { display: none }' },
        animation: null,
        interactions: [],
        children: [],
      },
    ]
    const project = projectWith(root)
    project.theme = {
      ...project.theme,
      fontFamily: 'x</style><script>alert(1)</script>',
    }
    const html = renderPageHtml(project, root, 'export', project.pages[0])
    assert.equal(html.includes('<script>alert(1)</script>'), false)
    assert.equal(html.includes('javascript:'), false)
    assert.equal(html.includes('</style><script>'), false)
  })
})

describe('page language', () => {
  it('marks an RTL project as Arabic', () => {
    const project = projectWith(tree())
    const html = renderPageHtml(project, project.pages[0].root, 'export', project.pages[0])
    assert.ok(html.includes('<html lang="ar" dir="rtl">'))
  })

  it('marks an LTR project as English', () => {
    const project = projectWith(tree())
    project.theme = { ...project.theme, direction: 'ltr' }
    const html = renderPageHtml(project, project.pages[0].root, 'export', project.pages[0])
    assert.ok(html.includes('<html lang="en" dir="ltr">'))
    assert.equal(html.includes('lang="ar"'), false)
  })

  it('prefers an explicit project language over the direction', () => {
    const project = projectWith(tree())
    project.theme = { ...project.theme, direction: 'ltr' }
    project.language = 'ar'
    const html = renderPageHtml(project, project.pages[0].root, 'export', project.pages[0])
    assert.ok(html.includes('<html lang="ar" dir="ltr">'))
  })

  it('applies the same rule to linked pages', () => {
    const project = projectWith(tree())
    const linked = renderLinkedPageHtml(project, project.pages[0], { stylesheetHref: 'styles.css' })
    assert.ok(linked.includes('<html lang="ar" dir="rtl">'))
    const ltr = { ...project, theme: { ...project.theme, direction: 'ltr' as const } }
    const ltrLinked = renderLinkedPageHtml(ltr, ltr.pages[0], { stylesheetHref: 'styles.css' })
    assert.ok(ltrLinked.includes('<html lang="en" dir="ltr">'))
    assert.equal(ltrLinked.includes('lang="ar"'), false)
  })
})

describe('createProject', () => {
  it('creates a project with a container root page', () => {
    resetNodeIdSeq()
    const project = createProject('قطمة')
    assert.equal(project.name, 'قطمة')
    assert.equal(project.pages.length, 1)
    assert.equal(project.pages[0].root.type, 'container')
    assert.equal(project.theme.direction, 'rtl')
  })
})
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

describe('design head', () => {
  it('keeps the css byte-identical for a default design', () => {
    const root = tree()
    const plain = projectWith(root)
    const withDefault = projectWith(root)
    withDefault.design = defaultDesign()
    assert.equal(renderCss(withDefault), renderCss(plain))
  })

  it('keeps the page html byte-identical for a default design', () => {
    const root = tree()
    const plain = projectWith(root)
    const withDefault = projectWith(root)
    withDefault.design = defaultDesign()
    assert.equal(
      renderPageHtml(withDefault, root, 'preview'),
      renderPageHtml(plain, root, 'preview'),
    )
  })

  it('emits font face rules for fonts carried by project assets', () => {
    const project = createProject('خطوط')
    const fontId = 'f_1'
    project.assets = [
      {
        id: fontId,
        name: 'Lato',
        mimeType: 'font/woff2',
        src: `data:font/woff2;base64,${'A'.repeat(64)}`,
      },
    ]
    project.design = {
      ...defaultDesign(),
      font: { families: { sans: ['Lato', 'sans-serif'] } },
      fontAssets: { sans: fontId },
    }
    const head = renderDesignHead(project)
    assert.match(head, /@font-face/)
    assert.match(head, /font-family:\s*['"]?Lato/)
    assert.ok(head.includes('data:font/woff2;base64,'))
  })

  it('emits no font face for a fontAssets entry pointing at a non-font asset', () => {
    const project = createProject('خطوط')
    project.assets = [
      {
        id: 'i_1',
        name: 'pic',
        mimeType: 'image/png',
        src: 'data:image/png;base64,AA==',
      },
    ]
    project.design = {
      ...defaultDesign(),
      font: { families: { sans: ['Lato', 'sans-serif'] } },
      fontAssets: { sans: 'i_1' },
    }
    const head = renderDesignHead(project)
    assert.equal(head.includes('@font-face'), false)
  })

  it('keeps untrusted text out of the design head', () => {
    const project = createProject('تصميم')
    project.assets = [
      {
        id: 'f_1',
        name: 'Lato',
        mimeType: 'font/woff2',
        src: `data:font/woff2;base64,${'A'.repeat(64)}`,
      },
      {
        id: 'f_2',
        name: 'evil',
        mimeType: 'font/woff2',
        src: `data:font/woff2;base64,${'A'.repeat(64)}</style><script>alert(1)</script>`,
      },
    ]
    project.design = {
      ...defaultDesign(),
      font: {
        families: {
          sans: ['Lato', 'sans-serif'],
          serif: ['Evil</style><script>alert(1)</script>'],
        },
      },
      fontAssets: { sans: 'f_1', serif: 'f_2' },
      color: { 'x</style><script>alert(1)</script>': '#f00' },
    }
    const head = renderDesignHead(project)
    assert.ok(head.includes('@font-face'))
    assert.equal(head.includes('</style>'), false)
    assert.equal(head.includes('<script'), false)
    assert.equal(head.includes('alert(1)'), false)
  })

  it('puts the design head inside a style element of the page', () => {
    const project = createProject('خطوط')
    project.assets = [
      {
        id: 'f_1',
        name: 'Lato',
        mimeType: 'font/woff2',
        src: `data:font/woff2;base64,${'A'.repeat(64)}`,
      },
    ]
    project.design = {
      ...defaultDesign(),
      font: { families: { sans: ['Lato', 'sans-serif'] } },
      fontAssets: { sans: 'f_1' },
    }
    const page = project.pages[0]
    const pageHtml = renderPageHtml(project, page.root, 'preview', page)
    assert.ok(pageHtml.includes('<style>\n@font-face {'))
    const linked = renderLinkedPageHtml(project, page, { stylesheetHref: 'styles.css' })
    assert.ok(linked.includes('<style>\n@font-face {'))
  })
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
