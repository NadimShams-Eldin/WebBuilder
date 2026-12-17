import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createNode } from '../editor/createNode.ts'
import { createProject } from '../editor/createProject.ts'
import { addPageToProject, internalHref } from '../editor/pages.ts'
import { sanitizeProject } from '../editor/projectJson.ts'
import { buildSite, decodeDataUrl, needsSiteScript, siteZipName } from './site.ts'

const PNG_DATA =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='

function createUtf16LeSvgDataUrl(markup: string): string {
  const bytes = Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(markup, 'utf16le')])
  return `data:image/svg+xml;base64,${bytes.toString('base64')}`
}

const HOSTILE_UTF16_SVG = createUtf16LeSvgDataUrl(
  '<svg xmlns:svg="http://www.w3.org/2000/svg"><svg:script>alert(6)</svg:script></svg>',
)

describe('carousel script gate', () => {
  function projectWithCarousel() {
    const project = createProject('معرض')
    const carousel = createNode('carousel', 'cr_gate')
    carousel.children = [createNode('heading', 'cr_a'), createNode('text', 'cr_b')]
    project.pages[0].root.children = [carousel]
    return project
  }

  it('needs the site script when a page carries a carousel', () => {
    assert.equal(needsSiteScript(projectWithCarousel()), true)
    assert.equal(needsSiteScript(createProject('بلا كاروسيل')), false)
  })

  it('writes the carousel body into script.js', () => {
    const files = buildSite(projectWithCarousel())
    const script = files.find((file) => file.path === 'script.js')
    assert.ok(script, 'script.js exists')
    const text =
      typeof script.content === 'string' ? script.content : new TextDecoder().decode(script.content)
    assert.ok(text.includes('data-qcarousel-next'), 'the carousel body is in script.js')
  })
})

describe('decodeDataUrl', () => {
  it('decodes base64 and URI data URLs', () => {
    const png = decodeDataUrl(PNG_DATA)
    assert.ok(png)
    assert.equal(png[0], 0x89)
    assert.equal(png[1], 0x50)

    const svg = decodeDataUrl('data:image/svg+xml,' + encodeURIComponent('<svg></svg>'))
    assert.ok(svg)
    assert.equal(new TextDecoder().decode(svg), '<svg></svg>')
    assert.equal(decodeDataUrl('https://ex.com/a.png'), null)
  })
})

describe('buildSite', () => {
  it('emits linked html, shared css, and resolved page links', () => {
    const start = createProject('موقع تجريبي')
    const added = addPageToProject(start, 'About')
    const home = added.project.pages[0]
    const about = added.project.pages[1]
    home.root.children = [
      {
        ...createNode('link', 'to-about'),
        props: { text: 'About', href: internalHref(about.id), target: '_self' },
      },
    ]
    about.root.children = [
      {
        ...createNode('link', 'to-home'),
        props: { text: 'Home', href: internalHref(home.id), target: '_self' },
      },
    ]
    const project = { ...added.project, pages: [home, about] }
    const files = buildSite(project)
    const paths = files.map((file) => file.path)
    assert.deepEqual(paths.sort(), ['about.html', 'index.html', 'styles.css'].sort())

    const index = files.find((file) => file.path === 'index.html')
    assert.ok(index)
    assert.equal(typeof index.content, 'string')
    const html = String(index.content)
    assert.ok(html.includes('href="styles.css"'))
    assert.ok(html.includes('href="about.html"'))
    assert.equal(html.includes('page:'), false)
    assert.equal(html.includes('<style>'), false)
    assert.equal(html.includes('script.js'), false)
    assert.equal(html.includes('qitma-canvas'), false)

    const css = files.find((file) => file.path === 'styles.css')
    assert.ok(css)
    assert.ok(String(css.content).includes('direction: rtl'))
    assert.equal(siteZipName(project), 'موقع-تجريبي-site.zip')
  })

  it('writes assets as files and rewrites media src', () => {
    const project = createProject()
    project.assets = [
      { id: 'logo', name: 'Logo.PNG', mimeType: 'image/png', src: PNG_DATA },
      { id: 'dup', name: 'Logo.PNG', mimeType: 'image/png', src: PNG_DATA },
    ]
    project.pages[0].root.children = [
      {
        ...createNode('image', 'hero'),
        props: { src: 'asset:logo', alt: 'شعار' },
      },
      {
        ...createNode('image', 'copy'),
        props: { src: 'asset:dup', alt: 'نسخة' },
      },
      {
        ...createNode('image', 'remote'),
        props: { src: 'https://ex.com/a.png', alt: 'خارجي' },
      },
    ]
    const files = buildSite(project)
    const paths = files.map((file) => file.path)
    assert.ok(paths.includes('assets/logo.png'))
    assert.ok(paths.includes('assets/logo-2.png'))
    const index = String(files.find((file) => file.path === 'index.html')?.content)
    assert.ok(index.includes('src="assets/logo.png"'))
    assert.ok(index.includes('src="assets/logo-2.png"'))
    assert.ok(index.includes('src="https://ex.com/a.png"'))
    assert.equal(index.includes('asset:'), false)
    assert.equal(index.includes('data:image/png'), false)
    const bytes = files.find((file) => file.path === 'assets/logo.png')?.content
    assert.ok(bytes instanceof Uint8Array)
    assert.equal(bytes[0], 0x89)
  })

  it('drops assets that are not allowed types or carry script handlers', () => {
    const imported = sanitizeProject({
      id: 'prj',
      name: 'asset audit',
      theme: { direction: 'rtl' },
      pages: [
        {
          id: 'p1',
          name: 'Home',
          slug: 'index',
          root: {
            id: 'r',
            type: 'container',
            name: 'root',
            props: {},
            style: {},
            animation: null,
            interactions: [],
            children: [],
          },
        },
      ],
      assets: [
        {
          id: 'a1',
          name: 'evil.svg',
          mimeType: 'image/svg+xml',
          src: 'data:image/svg+xml,' + encodeURIComponent('<svg onload="alert(1)"></svg>'),
        },
        {
          id: 'a2',
          name: 'page.html',
          mimeType: 'text/html',
          src: 'data:text/html,<script>alert(2)</script>',
        },
        {
          id: 'a3',
          name: 'ok.svg',
          mimeType: 'image/svg+xml',
          src:
            'data:image/svg+xml,' + encodeURIComponent('<svg><rect width="10" height="10"/></svg>'),
        },
        { id: 'a4', name: 'ok.png', mimeType: 'image/png', src: PNG_DATA },
        {
          id: 'a5',
          name: 'evil-ns.svg',
          mimeType: 'image/svg+xml',
          src:
            'data:image/svg+xml,' +
            encodeURIComponent(
              '<svg:script xmlns:svg="http://www.w3.org/2000/svg">alert(5)</svg:script>',
            ),
        },
        {
          id: 'a6',
          name: 'evil-utf16-le.svg',
          mimeType: 'image/svg+xml',
          src: HOSTILE_UTF16_SVG,
        },
      ],
      components: [],
    })
    assert.ok(imported)
    const kept = imported?.assets.map((asset) => asset.id).sort()
    assert.deepEqual(kept, ['a3', 'a4'])

    const hostile = createProject()
    hostile.assets = [
      {
        id: 'a1',
        name: 'evil.svg',
        mimeType: 'image/svg+xml',
        src: 'data:image/svg+xml,' + encodeURIComponent('<svg onload="alert(1)"></svg>'),
      },
      {
        id: 'a2',
        name: 'page.html',
        mimeType: 'text/html',
        src: 'data:text/html,<script>alert(2)</script>',
      },
      {
        id: 'a5',
        name: 'evil-ns.svg',
        mimeType: 'image/svg+xml',
        src:
          'data:image/svg+xml,' +
          encodeURIComponent(
            '<svg:script xmlns:svg="http://www.w3.org/2000/svg">alert(5)</svg:script>',
          ),
      },
      {
        id: 'a6',
        name: 'evil-utf16-le.svg',
        mimeType: 'image/svg+xml',
        src: HOSTILE_UTF16_SVG,
      },
    ]
    const hostileImage = createNode('image', 'hostile-svg')
    hostileImage.props = { src: 'asset:a6', alt: 'أصل معادٍ' }
    hostile.pages[0].root.children = [hostileImage]
    const files = buildSite(hostile)
    const assetPaths = files
      .filter((file) => file.path.startsWith('assets/'))
      .map((file) => file.path)
    assert.deepEqual(assetPaths, [])
    const html = String(files.find((file) => file.path === 'index.html')?.content)
    assert.equal(html.includes('assets/'), false)
    assert.equal(html.includes('assets/evil-ns.svg'), false)
    assert.equal(html.includes('assets/evil-utf16-le.svg'), false)
  })

  it('adds script.js only when a page uses scroll animation', () => {
    const project = createProject()
    const heading = createNode('heading', 'h')
    heading.animation = {
      trigger: 'scroll',
      effect: 'fade',
      delay: 0,
      duration: 0.6,
      easing: 'ease',
    }
    project.pages[0].root.children = [heading]
    assert.equal(needsSiteScript(project), true)
    const files = buildSite(project)
    assert.ok(files.some((file) => file.path === 'script.js'))
    const index = String(files.find((file) => file.path === 'index.html')?.content)
    assert.ok(index.includes('src="script.js"'))
    assert.ok(
      String(files.find((file) => file.path === 'script.js')?.content).includes(
        'IntersectionObserver',
      ),
    )

    heading.animation = {
      trigger: 'load',
      effect: 'fade',
      delay: 0,
      duration: 0.6,
      easing: 'ease',
    }
    const noScroll = buildSite(project)
    assert.equal(
      noScroll.some((file) => file.path === 'script.js'),
      false,
    )
  })

  it('adds the modal script body to script.js when a page uses a modal', () => {
    const project = createProject()
    const modal = createNode('modal', 'm_1')
    modal.children = [createNode('button', 'm_1t'), createNode('text', 'm_1b')]
    project.pages[0].root.children = [modal]
    assert.equal(needsSiteScript(project), true)
    const files = buildSite(project)
    assert.ok(files.some((file) => file.path === 'script.js'))
    const index = String(files.find((file) => file.path === 'index.html')?.content)
    assert.ok(index.includes('src="script.js"'))
    assert.ok(
      String(files.find((file) => file.path === 'script.js')?.content).includes('data-qmodal-open'),
    )

    // Second page with a modal (modal on pages[1])
    const project2 = createProject()
    const page2 = addPageToProject(project2, 'Page 2')
    const modal2 = createNode('modal', 'm_2')
    modal2.children = [createNode('image', 'm_2t'), createNode('text', 'm_2b')]
    page2.project.pages[1].root.children = [modal2]
    assert.equal(needsSiteScript(page2.project), true)
    const files2 = buildSite(page2.project)
    assert.ok(files2.some((file) => file.path === 'script.js'))
    const index2 = String(files2.find((file) => file.path === 'index.html')?.content)
    // The second page's index.html should also contain the modal script
    assert.ok(index2.includes('src="script.js"'))
    assert.ok(
      String(files2.find((file) => file.path === 'script.js')?.content).includes(
        'data-qmodal-open',
      ),
    )

    const plain = createProject()
    plain.pages[0].root.children = [createNode('heading', 'h')]
    const noModal = buildSite(plain)
    assert.equal(
      noModal.some((file) => file.path === 'script.js'),
      false,
    )
  })
})
