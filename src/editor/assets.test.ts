import assert from 'node:assert/strict'
import { describe, it, afterEach } from 'node:test'
import { createNode } from './createNode.ts'
import { createProject } from './createProject.ts'
import { renderHtml } from './render.ts'
import {
  addAssetToProject,
  ALLOWED_ASSET_TYPES,
  assetHref,
  collectAssetUsages,
  countAssetUsages,
  filterAssets,
  insertAssetImage,
  isAllowedAssetType,
  isSafeAsset,
  removeAssetFromProject,
  renameAssetInProject,
  replaceAssetInProject,
  readFileAsAsset,
  resolveMediaSrc,
  uniqueAssetName,
} from './assets.ts'

const HOSTILE_SVG =
  '<svg xmlns:svg="http://www.w3.org/2000/svg"><svg:script>alert(1)</svg:script></svg>'

function createUtf16SvgDataUrl(markup: string, byteOrder: 'LE' | 'BE'): string {
  const bytes = new Uint8Array(2 + markup.length * 2)
  bytes[0] = byteOrder === 'LE' ? 0xff : 0xfe
  bytes[1] = byteOrder === 'LE' ? 0xfe : 0xff
  for (let index = 0; index < markup.length; index += 1) {
    const code = markup.charCodeAt(index)
    const offset = 2 + index * 2
    bytes[offset] = byteOrder === 'LE' ? code & 0xff : code >> 8
    bytes[offset + 1] = byteOrder === 'LE' ? code >> 8 : code & 0xff
  }
  return `data:image/svg+xml;base64,${Buffer.from(bytes).toString('base64')}`
}

function withLogo() {
  const project = addAssetToProject(createProject(), {
    id: 'a1',
    name: 'logo.png',
    mimeType: 'image/png',
    src: 'data:image/png;base64,xx',
  })
  const image = createNode('image', 'img')
  image.props = { src: assetHref('a1'), alt: 'شعار' }
  project.pages[0].root.children = [image]
  return project
}

describe('asset library', () => {
  it('renames uniquely and keeps other assets', () => {
    let project = withLogo()
    project = addAssetToProject(project, {
      id: 'a2',
      name: 'banner.png',
      mimeType: 'image/png',
      src: 'data:image/png;base64,yy',
    })
    const renamed = renameAssetInProject(project, 'a1', 'banner.png')
    assert.ok(renamed)
    assert.equal(renamed.assets[0].name, 'banner.png 2')
    assert.equal(uniqueAssetName(project, 'logo.png', 'a1'), 'logo.png')
    assert.equal(renameAssetInProject(project, 'missing', 'x'), null)
  })

  it('replaces file bytes without dropping usages', () => {
    const project = withLogo()
    const next = replaceAssetInProject(project, 'a1', {
      src: 'data:image/png;base64,zz',
      mimeType: 'image/png',
    })
    assert.ok(next)
    assert.equal(next.assets[0].src, 'data:image/png;base64,zz')
    assert.equal(next.pages[0].root.children[0].props.src, assetHref('a1'))
  })

  it('counts usages and unbinds them on delete', () => {
    const project = withLogo()
    const video = createNode('video', 'vid')
    video.props = { src: '', poster: assetHref('a1') }
    project.pages[0].root.children.push(video)
    assert.equal(countAssetUsages(project, 'a1'), 2)
    assert.equal(collectAssetUsages(project, 'a1')[1].field, 'poster')
    const next = removeAssetFromProject(project, 'a1')
    assert.equal(next.assets.length, 0)
    assert.equal(next.pages[0].root.children[0].props.src, '')
    assert.equal(next.pages[0].root.children[1].props.poster, '')
  })

  it('inserts an image node bound to the asset', () => {
    const project = withLogo()
    const result = insertAssetImage(project, 'a1', null)
    assert.ok(result)
    assert.equal(result.node.type, 'image')
    assert.equal(result.node.props.src, assetHref('a1'))
    assert.equal(result.project.pages[0].root.children.length, 2)
  })

  it('filters by name tokens', () => {
    const assets = [
      { id: 'a1', name: 'Hero art', mimeType: 'image/svg+xml', src: '' },
      { id: 'a2', name: 'logo.png', mimeType: 'image/png', src: '' },
    ]
    assert.equal(filterAssets(assets, 'hero').length, 1)
    assert.equal(filterAssets(assets, 'png').length, 1)
    assert.equal(filterAssets(assets, '').length, 2)
  })
})

describe('asset types', () => {
  it('accepts web fonts as project assets', () => {
    assert.ok(ALLOWED_ASSET_TYPES.includes('font/woff2'))
    assert.ok(ALLOWED_ASSET_TYPES.includes('font/woff'))
    assert.equal(isAllowedAssetType('font/woff2'), true)
    assert.equal(isAllowedAssetType('font/woff'), true)
    assert.equal(isAllowedAssetType('application/font-woff'), false)
  })
})

describe('SVG script elements', () => {
  it('should reject an SVG script element when its local name is script', () => {
    const cases = [
      '<script>alert(1)</script>',
      '<svg:script xmlns:svg="http://www.w3.org/2000/svg">alert(1)</svg:script>',
      '<x:script>alert(1)</x:script>',
      '<SCRIPT>alert(1)</SCRIPT>',
    ]

    for (const markup of cases) {
      const src = `data:image/svg+xml,${encodeURIComponent(markup)}`
      assert.equal(isSafeAsset('image/svg+xml', src), false)
    }
  })

  it('should accept SVG content when its local name is not script', () => {
    const cases = [
      '<svg><rect width="10" height="10" /></svg>',
      '<svg><text>hello</text></svg>',
      '<x:scripture>hello</x:scripture>',
      '<x:script-widget xmlns:x="urn:test">hello</x:script-widget>',
    ]

    for (const markup of cases) {
      const src = `data:image/svg+xml,${encodeURIComponent(markup)}`
      assert.equal(isSafeAsset('image/svg+xml', src), true)
    }
  })

  it('should reject an SVG script element when its bytes are UTF-16LE with a BOM', () => {
    const src = createUtf16SvgDataUrl(HOSTILE_SVG, 'LE')

    assert.equal(isSafeAsset('image/svg+xml', src), false)
  })

  it('should reject an SVG script element when its bytes are UTF-16BE with a BOM', () => {
    const src = createUtf16SvgDataUrl(HOSTILE_SVG, 'BE')

    assert.equal(isSafeAsset('image/svg+xml', src), false)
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

type FakeFileReaderResult = { ok: true; src: string } | { ok: false; error: 'read-failed' }

function installFakeFileReader(result: FakeFileReaderResult): () => void {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'FileReader')
  class FakeFileReader {
    result: string | null = null
    onload: ((ev: ProgressEvent<FileReader>) => void) | null = null
    onerror: ((ev: ProgressEvent<FileReader>) => void) | null = null
    readAsDataURL = (_file: File) => {
      if (result.ok) {
        this.result = result.src
        queueMicrotask(() => this.onload?.(null as unknown as ProgressEvent<FileReader>))
      } else {
        queueMicrotask(() => this.onerror?.(null as unknown as ProgressEvent<FileReader>))
      }
    }
    abort = () => {}
  }
  Object.defineProperty(globalThis, 'FileReader', {
    configurable: true,
    value: FakeFileReader,
  })
  return () => {
    if (original) Object.defineProperty(globalThis, 'FileReader', original)
    else Reflect.deleteProperty(globalThis, 'FileReader')
  }
}

function fileStub(name: string, type: string, size: number): File {
  const file = new File([], name, { type }) as File & { size: number }
  Object.defineProperty(file, 'size', { value: size, configurable: true })
  return file
}

describe('readFileAsAsset upload boundary', () => {
  let restoreReader: (() => void) | null = null

  afterEach(() => {
    if (restoreReader) {
      restoreReader()
      restoreReader = null
    }
  })

  it('should reject hostile UTF-8 SVG when local upload is unsafe', async () => {
    restoreReader = installFakeFileReader({
      ok: true,
      src: 'data:image/svg+xml,<svg><script>alert(1)</script></svg>',
    })
    const result = await readFileAsAsset(fileStub('hostile.svg', 'image/svg+xml', 100))
    assert.deepEqual(result, { ok: false, error: 'unsafe-content' })
  })

  it('should reject hostile UTF-16LE BOM SVG when local upload is unsafe', async () => {
    restoreReader = installFakeFileReader({
      ok: true,
      src: createUtf16SvgDataUrl(HOSTILE_SVG, 'LE'),
    })
    const result = await readFileAsAsset(fileStub('hostile.svg', 'image/svg+xml', 100))
    assert.deepEqual(result, { ok: false, error: 'unsafe-content' })
  })

  it('should accept benign SVG when local upload passes the safety gate', async () => {
    const src = 'data:image/svg+xml,<svg><rect width="10" height="10" /></svg>'
    restoreReader = installFakeFileReader({ ok: true, src })
    const result = await readFileAsAsset(fileStub('benign.svg', 'image/svg+xml', 100))
    assert.deepEqual(result, {
      ok: true,
      asset: { name: 'benign.svg', mimeType: 'image/svg+xml', src },
    })
  })

  it('should accept benign PNG when local upload passes MIME and size checks', async () => {
    const src = 'data:image/png;base64,AA=='
    restoreReader = installFakeFileReader({ ok: true, src })
    const result = await readFileAsAsset(fileStub('benign.png', 'image/png', 100))
    assert.deepEqual(result, {
      ok: true,
      asset: { name: 'benign.png', mimeType: 'image/png', src },
    })
  })

  it('should report reader failure when FileReader rejects', async () => {
    restoreReader = installFakeFileReader({ ok: false, error: 'read-failed' })
    const result = await readFileAsAsset(fileStub('broken.png', 'image/png', 100))
    assert.deepEqual(result, { ok: false, error: 'read-failed' })
  })
})
