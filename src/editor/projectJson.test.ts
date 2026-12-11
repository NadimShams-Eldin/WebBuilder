import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { addAssetToProject, assetHref, MAX_ASSET_SRC_CHARS, resolveMediaSrc } from './assets.ts'
import { createNode } from './createNode.ts'
import { createProject } from './createProject.ts'
import {
  estimateProjectBytes,
  loadPersistedSession,
  parsePersistedSession,
  PROJECT_STORAGE_KEY,
  savePersistedSession,
} from './persist.ts'
import { parseProjectJson, serializeProject, MAX_ARRAY_LENGTH } from './projectJson.ts'
import { resolveTokenValue, defaultDesign } from './designTokens.ts'
import { renderHtml } from './render.ts'

describe('project json', () => {
  it('round-trips a valid project and rejects invalid input', () => {
    const project = createProject('قطمة')
    project.pages[0].root.children = [createNode('heading', 'h1')]
    const raw = serializeProject(project)
    const parsed = parseProjectJson(raw)
    assert.equal(parsed.ok, true)
    if (!parsed.ok) return
    assert.equal(parsed.project.name, 'قطمة')
    assert.equal(parsed.project.pages[0].root.children[0].type, 'heading')

    assert.equal(parseProjectJson('{').ok, false)
    assert.equal(parseProjectJson('null').ok, false)
    assert.equal(parseProjectJson('{"pages":[]}').ok, false)
  })

  it('drops unknown styles and unknown node types', () => {
    const raw = JSON.stringify({
      id: 'prj',
      name: 'x',
      theme: { direction: 'rtl' },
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
            style: { display: 'block', evil: 'none' },
            animation: null,
            children: [
              { id: 'bad', type: 'script', name: 'x', props: {}, style: {}, children: [] },
            ],
          },
        },
      ],
      assets: [],
    })
    const parsed = parseProjectJson(raw)
    assert.equal(parsed.ok, true)
    if (!parsed.ok) return
    assert.equal(parsed.project.pages[0].root.style.evil, undefined)
    assert.equal(parsed.project.pages[0].root.children.length, 0)
  })

  it('keeps a toggle disabled flag across serialize and parse', () => {
    const project = createProject('قطمة')
    const toggle = createNode('toggle', 'tg1')
    toggle.props = { text: 'تشغيل', checked: true, disabled: true }
    project.pages[0].root.children = [toggle]
    const parsed = parseProjectJson(serializeProject(project))
    assert.equal(parsed.ok, true)
    if (!parsed.ok) return
    const node = parsed.project.pages[0].root.children[0]
    assert.equal(node.type, 'toggle')
    assert.equal(node.props.checked, true)
    assert.equal(node.props.disabled, true)
  })

  it('keeps a modal open flag across serialize and parse', () => {
    const project = createProject('قطمة')
    const modal = createNode('modal', 'md1')
    modal.children = [createNode('button', 'md1t'), createNode('text', 'md1b')]
    modal.props = { open: true }
    project.pages[0].root.children = [modal]
    const parsed = parseProjectJson(serializeProject(project))
    assert.equal(parsed.ok, true)
    if (!parsed.ok) return
    const node = parsed.project.pages[0].root.children[0]
    assert.equal(node.props.open, true)
  })

  it('sanitizes the carousel interval on import', () => {
    const build = (interval: unknown) =>
      JSON.stringify({
        id: 'prj',
        name: 'x',
        theme: { direction: 'rtl' },
        pages: [
          {
            id: 'p',
            name: 'Home',
            slug: 'index',
            root: {
              id: 'r',
              type: 'container',
              name: 'root',
              props: {},
              style: {},
              animation: null,
              children: [
                {
                  id: 'c1',
                  type: 'carousel',
                  name: 'carousel',
                  props: { interval },
                  style: {},
                  animation: null,
                  children: [],
                },
              ],
            },
          },
        ],
      })
    const parsed = parseProjectJson(build(5))
    assert.equal(parsed.ok, true)
    if (!parsed.ok) return
    assert.equal(parsed.project.pages[0].root.children[0].props.interval, 5)
  })

  it('drops an out-of-range or malformed carousel interval', () => {
    const build = (interval: unknown) =>
      JSON.stringify({
        id: 'prj',
        name: 'x',
        theme: { direction: 'rtl' },
        pages: [
          {
            id: 'p',
            name: 'Home',
            slug: 'index',
            root: {
              id: 'r',
              type: 'container',
              name: 'root',
              props: {},
              style: {},
              animation: null,
              children: [
                {
                  id: 'c1',
                  type: 'carousel',
                  name: 'carousel',
                  props: { interval },
                  style: {},
                  animation: null,
                  children: [],
                },
              ],
            },
          },
        ],
      })
    for (const interval of [0, 61, 'x', 2.5, -1]) {
      const parsed = parseProjectJson(build(interval))
      assert.equal(parsed.ok, true)
      if (!parsed.ok) return
      assert.equal(
        parsed.project.pages[0].root.children[0].props.interval,
        undefined,
        `the ${String(interval)} interval`,
      )
    }
  })

  it('keeps a design and its node token signals across serialize and parse', () => {
    const project = createProject('قطمة')
    project.design = { ...defaultDesign(), space: { '4': '1.25rem' } }
    const button = createNode('button', 'b_9')
    button.style = { padding: '1rem' }
    button.tokens = { padding: 'space-4' }
    project.pages[0].root.children = [button]
    const parsed = parseProjectJson(serializeProject(project))
    assert.equal(parsed.ok, true)
    if (!parsed.ok) return
    assert.equal(resolveTokenValue(parsed.project.design || defaultDesign(), 'space-4'), '1.25rem')
    assert.deepEqual(parsed.project.pages[0].root.children[0].tokens, { padding: 'space-4' })
  })

  it('drops a hostile design payload on import', () => {
    const raw = JSON.stringify({
      id: 'prj',
      name: 'x',
      theme: { direction: 'rtl' },
      design: {
        space: { '4': '1rem', evil: 'url(javascript:alert(1))' },
        color: { shades: { bad: 'javascript:alert(1)' }, ok: '#fff' },
        size: { '9999': '999999rem' },
      },
      pages: [
        {
          id: 'p',
          name: 'Home',
          slug: 'index',
          root: {
            id: 'r',
            type: 'container',
            name: 'root',
            props: {},
            style: {},
            animation: null,
            children: [
              {
                id: 'bad1',
                type: 'button',
                name: 'زر',
                props: {},
                style: {},
                animation: null,
                tokens: { padding: 'space-evil', color: 'nope-1' },
                children: [],
              },
            ],
          },
        },
      ],
    })
    const parsed = parseProjectJson(raw)
    assert.equal(parsed.ok, true)
    if (!parsed.ok) return
    const design = parsed.project.design || defaultDesign()
    assert.equal(resolveTokenValue(design, 'space-4'), '1rem')
    assert.equal(resolveTokenValue(design, 'space-evil'), undefined)
    assert.equal(parsed.project.pages[0].root.children[0].tokens, undefined) // كل المراجع باطلة
  })

  it('drops a token signal whose key is not a css property the renderer emits', () => {
    const raw = JSON.stringify({
      id: 'prj',
      name: 'x',
      theme: { direction: 'rtl' },
      pages: [
        {
          id: 'p',
          name: 'Home',
          slug: 'index',
          root: {
            id: 'r',
            type: 'container',
            name: 'root',
            props: {},
            style: {},
            animation: null,
            children: [
              {
                id: 'c1',
                type: 'button',
                name: 'زر',
                props: {},
                style: {},
                animation: null,
                tokens: { mozBinding: 'space-4', padding: 'space-4' },
                children: [],
              },
            ],
          },
        },
      ],
    })
    const parsed = parseProjectJson(raw)
    assert.equal(parsed.ok, true)
    if (!parsed.ok) return
    // the allowlisted key survives; a propagation must never be able to inject
    // a property the renderer does not emit
    assert.deepEqual(parsed.project.pages[0].root.children[0].tokens, { padding: 'space-4' })
  })

  it('carries a custom text scale across serialize and parse', () => {
    const project = createProject('قطمة')
    project.design = { ...defaultDesign(), text: { ...defaultDesign().text, lg: '1.375rem' } }
    const parsed = parseProjectJson(serializeProject(project))
    assert.equal(parsed.ok, true)
    if (!parsed.ok) return
    assert.equal(parsed.project.design?.text.lg, '1.375rem')
    assert.equal(parsed.project.design?.text.xs, '0.75rem')
  })

  it('drops a design color shade whose value is not a color', () => {
    const raw = JSON.stringify({
      id: 'prj',
      name: 'x',
      theme: { direction: 'rtl' },
      design: { color: { 'red-500': 'not-a-color', 'ok-500': '#3b82f6' } },
      pages: [
        {
          id: 'p',
          name: 'Home',
          slug: 'index',
          root: {
            id: 'r',
            type: 'container',
            name: 'root',
            props: {},
            style: {},
            animation: null,
            children: [],
          },
        },
      ],
    })
    const parsed = parseProjectJson(raw)
    assert.equal(parsed.ok, true)
    if (!parsed.ok) return
    const design = parsed.project.design || defaultDesign()
    // the shade name is not a css prop, so the value is checked AS a color
    assert.equal(design.color['ok-500'], '#3b82f6')
    assert.equal(design.color['red-500'], undefined)
  })

  it('carries fontAssets through the sanitizer and drops hostile entries', () => {
    const raw = JSON.stringify({
      id: 'prj',
      name: 'x',
      theme: { direction: 'rtl' },
      design: {
        fontAssets: { sans: 'f_1', hostile: 5, arr: ['x'], num: 7 },
      },
      pages: [
        {
          id: 'p',
          name: 'Home',
          slug: 'index',
          root: {
            id: 'r',
            type: 'container',
            name: 'root',
            props: {},
            style: {},
            animation: null,
            children: [],
          },
        },
      ],
    })
    const parsed = parseProjectJson(raw)
    assert.equal(parsed.ok, true)
    if (!parsed.ok) return
    const design = parsed.project.design || defaultDesign()
    assert.deepEqual(design.fontAssets, { sans: 'f_1' })
  })

  it('keeps the font stack an array across serialize and parse', () => {
    const project = createProject('خطوط')
    project.design = {
      ...defaultDesign(),
      font: { families: { sans: ['Lato', 'sans-serif'] } },
      fontAssets: { sans: 'f_1' },
    }
    const parsed = parseProjectJson(serializeProject(project))
    assert.equal(parsed.ok, true)
    if (!parsed.ok) return
    const design = parsed.project.design || defaultDesign()
    assert.deepEqual(design.font.families.sans, ['Lato', 'sans-serif'])
    assert.deepEqual(design.fontAssets, { sans: 'f_1' })
  })

  it('loads a project whose font stack and font token are hostile', () => {
    const raw = JSON.stringify({
      id: 'prj',
      name: 'x',
      theme: { direction: 'rtl' },
      design: { font: { families: { sans: ['Lato', 'sans-serif'] } } },
      pages: [
        {
          id: 'p',
          name: 'Home',
          slug: 'index',
          root: {
            id: 'r',
            type: 'container',
            name: 'root',
            props: {},
            style: {},
            animation: null,
            children: [
              {
                id: 'bad1',
                type: 'text',
                name: 'نص',
                props: { text: 'x' },
                style: {},
                animation: null,
                tokens: { fontFamily: 'font-sans' },
                children: [],
              },
            ],
          },
        },
      ],
    })
    const parsed = parseProjectJson(raw)
    assert.equal(parsed.ok, true)
    if (!parsed.ok) return
    const design = parsed.project.design || defaultDesign()
    assert.deepEqual(design.font.families.sans, ['Lato', 'sans-serif'])
    assert.deepEqual(parsed.project.pages[0].root.children[0].tokens, { fontFamily: 'font-sans' })
  })

  it('caps the carried font assets entries and drops unsafe ids', () => {
    const fontAssets: Record<string, string> = {}
    for (let index = 0; index < MAX_ARRAY_LENGTH + 5; index += 1) {
      fontAssets[`family${index}`] = `asset${index}`
    }
    fontAssets['bad family'] = 'asset1'
    fontAssets['evil'] = 'asset 2'
    const raw = JSON.stringify({
      id: 'prj',
      name: 'x',
      theme: { direction: 'rtl' },
      design: { fontAssets },
      pages: [
        {
          id: 'p',
          name: 'Home',
          slug: 'index',
          root: {
            id: 'r',
            type: 'container',
            name: 'root',
            props: {},
            style: {},
            animation: null,
            children: [],
          },
        },
      ],
    })
    const parsed = parseProjectJson(raw)
    assert.equal(parsed.ok, true)
    if (!parsed.ok) return
    const carried = parsed.project.design?.fontAssets || {}
    assert.equal(Object.keys(carried).length, MAX_ARRAY_LENGTH)
    assert.equal('bad family' in carried, false)
    assert.equal('evil' in carried, false)
  })

  it('drops a design value above the numeric ceiling', () => {
    const raw = JSON.stringify({
      id: 'prj',
      name: 'x',
      theme: { direction: 'rtl' },
      design: {
        size: { huge: '999999rem', big: '100rem', ok: '24rem' },
        space: { huge: '999999px', ok: '1rem' },
      },
      pages: [
        {
          id: 'p',
          name: 'Home',
          slug: 'index',
          root: {
            id: 'r',
            type: 'container',
            name: 'root',
            props: {},
            style: {},
            animation: null,
            children: [],
          },
        },
      ],
    })
    const parsed = parseProjectJson(raw)
    assert.equal(parsed.ok, true)
    if (!parsed.ok) return
    const design = parsed.project.design || defaultDesign()
    assert.equal(resolveTokenValue(design, 'size-huge'), undefined)
    assert.equal(resolveTokenValue(design, 'size-big'), '100rem')
    assert.equal(resolveTokenValue(design, 'size-ok'), '24rem')
    assert.equal(resolveTokenValue(design, 'space-huge'), undefined)
    assert.equal(resolveTokenValue(design, 'space-ok'), '1rem')
  })

  it('keeps the default scale for the kinds a partial design omits', () => {
    const raw = JSON.stringify({
      id: 'prj',
      name: 'x',
      theme: { direction: 'rtl' },
      design: { color: { red: '#f00' } },
      pages: [
        {
          id: 'p',
          name: 'Home',
          slug: 'index',
          root: {
            id: 'r',
            type: 'container',
            name: 'root',
            props: {},
            style: {},
            animation: null,
            children: [],
          },
        },
      ],
    })
    const parsed = parseProjectJson(raw)
    assert.equal(parsed.ok, true)
    if (!parsed.ok) return
    const design = parsed.project.design || defaultDesign()
    assert.equal(resolveTokenValue(design, 'color-red'), '#f00')
    assert.equal(resolveTokenValue(design, 'space-4'), '1rem')
    assert.equal(resolveTokenValue(design, 'size-96'), '24rem')
    assert.ok(resolveTokenValue(design, 'font-sans'))
  })
})

describe('project schema version', () => {
  it('writes and reads version 1', () => {
    const project = createProject('إصدار')
    const raw = serializeProject(project)
    assert.ok(raw.includes('"version": 1'))
    const parsed = parseProjectJson(raw)
    assert.equal(parsed.ok, true)
    if (!parsed.ok) return
    assert.equal(parsed.project.version, 1)
  })

  it('accepts a project without a version and upgrades it', () => {
    const raw = JSON.stringify({
      id: 'prj',
      name: 'قديم',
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
    })
    const parsed = parseProjectJson(raw)
    assert.equal(parsed.ok, true)
    if (!parsed.ok) return
    assert.equal(parsed.project.version, 1)
  })

  it('rejects a future version with a specific error', () => {
    const raw = JSON.stringify({
      version: 2,
      id: 'prj',
      name: 'مستقبلي',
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
    })
    const parsed = parseProjectJson(raw)
    assert.deepEqual(parsed, { ok: false, error: 'unsupported-version' })
  })

  it('persists the version through the session', () => {
    const store = new Map<string, string>()
    const storage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value)
      },
    }
    const project = createProject('جلسة')
    assert.deepEqual(savePersistedSession({ project, activePageId: null }, storage), { ok: true })
    const loaded = parsePersistedSession(storage.getItem(PROJECT_STORAGE_KEY))
    assert.ok(loaded)
    assert.equal(loaded?.project.version, 1)
  })
})

describe('persist session results', () => {
  function storageWith(fail?: (value: string) => void) {
    const store = new Map<string, string>()
    return {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        fail?.(value)
        store.set(key, value)
      },
    }
  }

  it('reports success with a SaveResult', () => {
    const project = createProject('حفظ')
    const result = savePersistedSession({ project, activePageId: null }, storageWith())
    assert.deepEqual(result, { ok: true })
  })

  it('reports a quota failure without throwing', () => {
    const project = createProject('حفظ')
    const result = savePersistedSession(
      { project, activePageId: null },
      storageWith(() => {
        const error = new Error('quota')
        error.name = 'QuotaExceededError'
        throw error
      }),
    )
    assert.deepEqual(result, { ok: false, error: 'quota' })
  })

  it('reports an unknown failure for other storage errors', () => {
    const project = createProject('حفظ')
    const result = savePersistedSession(
      { project, activePageId: null },
      storageWith(() => {
        throw new Error('boom')
      }),
    )
    assert.deepEqual(result, { ok: false, error: 'unknown' })
  })

  it('reports unavailable storage when there is no storage', () => {
    const project = createProject('حفظ')
    assert.deepEqual(savePersistedSession({ project, activePageId: null }, null), {
      ok: false,
      error: 'unavailable',
    })
  })

  it('estimates the project size and grows with content', () => {
    const session = { project: createProject('حجم'), activePageId: null }
    const base = estimateProjectBytes(session)
    const bigger = addAssetToProject(session.project, {
      id: 'a1',
      name: 'logo.png',
      mimeType: 'image/png',
      src: 'data:image/png;base64,AA==',
    })
    const grown = addAssetToProject(bigger, {
      id: 'a2',
      name: 'big.png',
      mimeType: 'image/png',
      src: `data:image/png;base64,${'A'.repeat(2000)}`,
    })
    assert.ok(base > 0)
    assert.ok(estimateProjectBytes({ project: bigger, activePageId: null }) > base)
    assert.ok(
      estimateProjectBytes({ project: grown, activePageId: null }) >
        estimateProjectBytes({ project: bigger, activePageId: null }),
    )
  })
})

describe('persist session', () => {
  it('saves and restores project plus active page', () => {
    const store = new Map<string, string>()
    const storage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value)
      },
    }
    const project = createProject()
    const added = {
      ...project,
      pages: [...project.pages, { ...project.pages[0], id: 'p2', name: 'About', slug: 'about' }],
    }
    assert.deepEqual(savePersistedSession({ project: added, activePageId: 'p2' }, storage), {
      ok: true,
    })
    assert.ok(store.get(PROJECT_STORAGE_KEY))
    const loaded = loadPersistedSession(storage)
    assert.ok(loaded)
    assert.equal(loaded.activePageId, 'p2')
    assert.equal(loaded.project.pages.length, 2)
    assert.equal(parsePersistedSession('not-json'), null)
  })

  it('keeps a large asset src intact across save and reload', () => {
    const src = `data:image/png;base64,${'A'.repeat(120_000)}`
    const project = addAssetToProject(createProject('كبير'), {
      id: 'a1',
      name: 'big.png',
      mimeType: 'image/png',
      src,
    })
    const store = new Map<string, string>()
    const storage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value)
      },
    }
    assert.deepEqual(savePersistedSession({ project, activePageId: null }, storage), { ok: true })
    const loaded = loadPersistedSession(storage)
    assert.ok(loaded)
    assert.equal(loaded.project.assets.length, 1)
    assert.equal(loaded.project.assets[0].src, src)
  })

  it('drops an asset whose src is longer than the accepted cap', () => {
    const project = createProject('طويل')
    const raw = JSON.stringify({
      ...project,
      assets: [
        {
          id: 'a1',
          name: 'huge.png',
          mimeType: 'image/png',
          src: `data:image/png;base64,${'A'.repeat(MAX_ASSET_SRC_CHARS + 1)}`,
        },
      ],
    })
    const parsed = parseProjectJson(raw)
    assert.equal(parsed.ok, true)
    if (!parsed.ok) return
    assert.equal(parsed.project.assets.length, 0)
  })
})

describe('assets', () => {
  it('resolves asset hrefs when rendering html', () => {
    const project = addAssetToProject(createProject(), {
      id: 'a1',
      name: 'logo.png',
      mimeType: 'image/png',
      src: 'data:image/png;base64,xx',
    })
    const href = assetHref('a1')
    assert.equal(resolveMediaSrc(project, href), 'data:image/png;base64,xx')
    const image = {
      ...createNode('image', 'img'),
      props: { src: href, alt: 'logo' },
    }
    const html = renderHtml(image, project, true)
    assert.ok(html.includes('src="data:image/png;base64,xx"'))
    assert.equal(html.includes(href), false)
  })
})
