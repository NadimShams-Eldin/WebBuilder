import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createProject } from './createProject.ts'
import { createNode } from './createNode.ts'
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
    // an English ltr page is a project whose language says so: the layout on
    // its own no longer decides it (the C3 temporary derivation is gone)
    project.theme = { ...project.theme, direction: 'ltr' }
    project.language = 'en'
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

  it('never derives the language from the direction', () => {
    // the importer upgrades every file, so a parsed project always carries a
    // language; the direction alone must not decide it any more
    const project = projectWith(tree())
    project.theme = { ...project.theme, direction: 'ltr' }
    delete project.language
    const html = renderPageHtml(project, project.pages[0].root, 'export', project.pages[0])
    // an unset language reads as the default, not as the layout's language
    assert.ok(html.includes('<html lang="ar" dir="ltr">'))
  })

  it('applies the same rule to linked pages', () => {
    const project = projectWith(tree())
    const linked = renderLinkedPageHtml(project, project.pages[0], { stylesheetHref: 'styles.css' })
    assert.ok(linked.includes('<html lang="ar" dir="rtl">'))
    // the linked page reads the language field too, not the direction
    const ltr = {
      ...project,
      language: 'en' as const,
      theme: { ...project.theme, direction: 'ltr' as const },
    }
    const ltrLinked = renderLinkedPageHtml(ltr, ltr.pages[0], { stylesheetHref: 'styles.css' })
    assert.ok(ltrLinked.includes('<html lang="en" dir="ltr">'))
    assert.equal(ltrLinked.includes('lang="ar"'), false)
  })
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

  it('emits var() references for values that match a declared custom property', () => {
    const project = createProject('توكن')
    const base = defaultDesign()
    project.design = { ...base, color: { ...base.color, sand: '#d4a373' } }
    const node = createNode('text', 't_token')
    node.style = { color: '#d4a373' }
    project.pages[0].root.children = [node]
    const css = renderCss(project)
    assert.ok(css.includes('var(--color-sand)'), css)
    const head = renderDesignHead(project)
    assert.ok(head.includes('--color-sand: #d4a373;'), head)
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
