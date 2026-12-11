import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { parseProjectJson } from './projectJson.ts'
import {
  sanitizeCssValue,
  sanitizeFontFamily,
  sanitizeHref,
  sanitizeId,
  sanitizeMediaSrc,
} from './sanitize.ts'

const MALICIOUS_FONT = 'system-ui, sans-serif</style><script>alert(1)</script>'
const CSS_BREAKOUT = 'red; } body { display: none }'

describe('sanitizeCssValue', () => {
  it('drops a value written in scientific notation or above the ceiling', () => {
    assert.equal(sanitizeCssValue('fontSize', '1e10rem'), null)
    assert.equal(sanitizeCssValue('fontSize', '100000rem'), null)
    assert.equal(sanitizeCssValue('fontSize', '10000px'), null)
    assert.equal(sanitizeCssValue('fontSize', '2rem'), '2rem')
    assert.equal(sanitizeCssValue('fontSize', '50vw'), '50vw')
  })

  it('keeps safe declaration values', () => {
    assert.equal(sanitizeCssValue('width', '16px'), '16px')
    assert.equal(sanitizeCssValue('fontWeight', 700), '700')
    assert.equal(sanitizeCssValue('display', 'flex'), 'flex')
    assert.equal(sanitizeCssValue('backgroundColor', '#2563eb'), '#2563eb')
    assert.equal(sanitizeCssValue('color', 'rgb(37 99 235 / 50%)'), 'rgb(37 99 235 / 50%)')
    assert.equal(sanitizeCssValue('color', 'transparent'), 'transparent')
    assert.equal(
      sanitizeCssValue('backgroundImage', 'linear-gradient(90deg, #fff, #000)'),
      'linear-gradient(90deg, #fff, #000)',
    )
    assert.equal(
      sanitizeCssValue('backgroundImage', 'url(https://ex.com/a.png)'),
      'url(https://ex.com/a.png)',
    )
    assert.equal(
      sanitizeCssValue('backgroundImage', 'url("data:image/png;base64,AA==")'),
      'url("data:image/png;base64,AA==")',
    )
  })

  it('rejects CSS breakout and script payloads', () => {
    assert.equal(sanitizeCssValue('color', CSS_BREAKOUT), null)
    assert.equal(sanitizeCssValue('width', '1px;}'), null)
    assert.equal(sanitizeCssValue('width', '</style><script>alert(1)</script>'), null)
    assert.equal(sanitizeCssValue('color', 'expression(alert(1))'), null)
    assert.equal(sanitizeCssValue('backgroundImage', 'url(javascript:alert(1))'), null)
    assert.equal(
      sanitizeCssValue('backgroundImage', 'url(data:text/html,<script>alert(1)</script>)'),
      null,
    )
    assert.equal(
      sanitizeCssValue('backgroundImage', 'url(https://ex.com/a.png); background: red'),
      null,
    )
    assert.equal(sanitizeCssValue('backgroundImage', 'url(https://ex.com/a.png'), null)
  })

  it('rejects overlong values, control characters and invalid numbers', () => {
    assert.equal(sanitizeCssValue('width', 'a'.repeat(201)), null)
    assert.equal(sanitizeCssValue('width', '10px\u0000'), null)
    assert.equal(sanitizeCssValue('width', Number.NaN), null)
    assert.equal(sanitizeCssValue('width', ''), null)
  })
})

describe('sanitizeFontFamily', () => {
  it('keeps font stacks', () => {
    assert.equal(sanitizeFontFamily('system-ui, sans-serif'), 'system-ui, sans-serif')
    assert.equal(
      sanitizeFontFamily("'Noto Kufi Arabic', sans-serif"),
      "'Noto Kufi Arabic', sans-serif",
    )
    assert.equal(sanitizeFontFamily('خط قطمة'), 'خط قطمة')
  })

  it('rejects markup and functions', () => {
    assert.equal(sanitizeFontFamily(MALICIOUS_FONT), '')
    assert.equal(sanitizeFontFamily('url(https://ex.com/font.woff)'), '')
    assert.equal(sanitizeFontFamily('a'.repeat(201)), '')
  })
})

describe('sanitizeHref', () => {
  it('keeps allowed schemes and relative paths', () => {
    const allowed = [
      'https://example.com/a?b=1',
      'http://example.com',
      'mailto:a@example.com',
      'tel:+123456',
      '#section',
      '/path/to/page',
      './relative',
      '../parent',
      'about.html',
      'page:p1',
      'asset:img1',
    ]
    for (const value of allowed) assert.equal(sanitizeHref(value), value)
  })

  it('neutralizes dangerous schemes', () => {
    const blocked = [
      'javascript:alert(1)',
      'JaVaScRiPt:alert(1)',
      'java\tscript:alert(1)',
      'data:text/html;base64,PHNjcmlwdD4=',
      'vbscript:msgbox(1)',
      '',
      '   ',
    ]
    for (const value of blocked) assert.equal(sanitizeHref(value), '#')
  })
})

describe('sanitizeMediaSrc', () => {
  it('keeps allowed media sources', () => {
    const allowed = [
      'https://example.com/a.png',
      'http://example.com/a.png',
      'data:image/png;base64,AA==',
      'data:image/svg+xml;utf8,<svg></svg>',
      'assets/a.png',
      '/assets/a.png',
      'asset:img1',
    ]
    for (const value of allowed) assert.equal(sanitizeMediaSrc(value), value)
    assert.equal(sanitizeMediaSrc(''), '')
  })

  it('rejects executable media sources', () => {
    const blocked = [
      'data:text/html,<script>alert(1)</script>',
      'data:application/javascript,alert(1)',
      'javascript:alert(1)',
      'vbscript:msgbox(1)',
    ]
    for (const value of blocked) assert.equal(sanitizeMediaSrc(value), '')
  })
})

describe('sanitizeId', () => {
  it('keeps safe identifiers', () => {
    assert.equal(sanitizeId('n_1k'), 'n_1k')
    assert.equal(sanitizeId('prj-42'), 'prj-42')
    assert.equal(sanitizeId('عنوان-1'), 'عنوان-1')
  })

  it('rejects markup, quotes and braces', () => {
    assert.equal(sanitizeId('x" onmouseover="alert(1)'), '')
    assert.equal(sanitizeId('a} body { display: none'), '')
    assert.equal(sanitizeId('<img src=x>'), '')
    assert.equal(sanitizeId(42), '')
    assert.equal(sanitizeId(''), '')
  })

  it('replaces hostile ids when importing a project', () => {
    const raw = JSON.stringify({
      id: 'x" onmouseover="alert(1)',
      name: 'id test',
      theme: { direction: 'rtl' },
      pages: [
        {
          id: 'x" onmouseover="alert(1)',
          name: 'Home',
          slug: 'x" onmouseover="alert(1)',
          root: {
            id: 'x" onmouseover="alert(1)',
            type: 'container',
            name: 'root',
            props: {},
            style: { display: 'block' },
            animation: null,
            interactions: [],
            children: [],
          },
        },
      ],
      assets: [],
      components: [],
    })
    const parsed = parseProjectJson(raw)
    assert.equal(parsed.ok, true)
    if (!parsed.ok) return
    const page = parsed.project.pages[0]
    for (const id of [parsed.project.id, page.id, page.root.id]) {
      assert.match(id, /^[\p{L}\p{N}_.-]+$/u)
      assert.equal(id.includes('onmouseover'), false)
    }
    assert.equal(page.root.style.display, 'block')
  })
})

describe('sanitizeProject depth and size limits', () => {
  function nest(depth: number): unknown {
    let node: unknown = { id: 'x', type: 'container', props: {}, style: {}, children: [] }
    for (let i = 0; i < depth; i += 1) {
      node = { id: 'x', type: 'container', props: {}, style: {}, children: [node] }
    }
    return node
  }

  function projectWith(root: unknown): string {
    return JSON.stringify({
      id: 'prj',
      name: 'limits',
      theme: { direction: 'rtl' },
      pages: [{ id: 'p1', name: 'Home', slug: 'index', root }],
      assets: [],
      components: [],
    })
  }

  function deepJson(depth: number): string {
    const open =
      '{"id":"r","type":"container","name":"n","props":{},"style":{},"animation":null,"interactions":[],"children":['
    const close = ']}'
    return (
      '{"id":"prj","name":"l","theme":{"direction":"rtl"},"pages":[{"id":"p1","name":"H","slug":"i","root":' +
      open.repeat(depth) +
      close.repeat(depth) +
      '}],"assets":[],"components":[]}'
    )
  }

  it('accepts a project nested within the depth limit', () => {
    const parsed = parseProjectJson(projectWith(nest(30)))
    assert.equal(parsed.ok, true)
  })

  it('truncates trees deeper than the limit instead of crashing', () => {
    const parsed = parseProjectJson(projectWith(nest(200)))
    assert.equal(parsed.ok, true)
    if (!parsed.ok) return
    let node = parsed.project.pages[0].root
    let depth = 0
    while (node.children.length > 0 && depth < 500) {
      node = node.children[0]
      depth += 1
    }
    assert.ok(depth <= 64)
  })

  it('parses pathologically deep json without throwing', () => {
    let result: { ok: boolean } | null = null
    assert.doesNotThrow(() => {
      result = parseProjectJson(deepJson(3000))
    })
    assert.notEqual(result, null)
  })

  it('caps imported string and array sizes', () => {
    const parsed = parseProjectJson(
      projectWith({
        id: 'r',
        type: 'text',
        name: 'نص',
        props: { text: 'x'.repeat(50_000), items: ['a', 'b'] },
        style: {},
        animation: null,
        interactions: [],
        children: [],
      }),
    )
    assert.equal(parsed.ok, true)
    if (!parsed.ok) return
    const text = parsed.project.pages[0].root.props.text ?? ''
    assert.ok(text.length <= 20_000)
  })
})

describe('sanitizeProject integration', () => {
  it('sanitizes imported theme values and node styles', () => {
    const raw = JSON.stringify({
      id: 'prj',
      name: 'x',
      theme: {
        fontFamily: MALICIOUS_FONT,
        backgroundColor: CSS_BREAKOUT,
        textColor: '#123456',
        direction: 'rtl',
      },
      pages: [
        {
          id: 'p',
          name: 'Home',
          slug: 'index',
          root: {
            id: 'root',
            type: 'container',
            name: 'root',
            props: {},
            style: { color: CSS_BREAKOUT, display: 'block' },
            animation: null,
            children: [],
          },
        },
      ],
      assets: [],
      components: [],
    })
    const parsed = parseProjectJson(raw)
    assert.equal(parsed.ok, true)
    if (!parsed.ok) return
    assert.equal(parsed.project.theme.fontFamily, 'system-ui, sans-serif')
    assert.equal(parsed.project.theme.backgroundColor, '#ffffff')
    assert.equal(parsed.project.theme.textColor, '#123456')
    assert.equal(parsed.project.pages[0].root.style.color, undefined)
    assert.equal(parsed.project.pages[0].root.style.display, 'block')
  })
})
