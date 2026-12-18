import assert from 'node:assert/strict'
import { describe, it, afterEach } from 'node:test'
import { createProject } from './createProject.ts'
import { emptyHistory } from './history.ts'
import { useEditorStore } from './store.ts'
import type { EditorState } from './store.ts'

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

function reset(patch: Partial<EditorState> = {}): void {
  const project = createProject('اختبار')
  useEditorStore.setState({
    project,
    projectTrusted: false,
    selectedId: null,
    activePageId: project.pages[0]?.id ?? null,
    paletteOpen: false,
    shortcutsOpen: false,
    publishOpen: false,
    lastInsertError: null,
    dropPreview: null,
    timelineOpen: false,
    styleClipboard: null,
    workspace: 'compose',
    history: emptyHistory(),
    locale: 'en',
    ...patch,
  })
}

describe('store assets: upload safety gate', () => {
  let restoreReader: (() => void) | null = null

  afterEach(() => {
    if (restoreReader) {
      restoreReader()
      restoreReader = null
    }
  })

  it('should leave the project unchanged when hostile add is rejected', async () => {
    restoreReader = installFakeFileReader({
      ok: true,
      src: 'data:image/svg+xml,<svg><script>alert(1)</script></svg>',
    })
    reset()
    const before = useEditorStore.getState().project

    const result = await useEditorStore
      .getState()
      .addAsset(fileStub('hostile.svg', 'image/svg+xml', 100))

    assert.equal(result, null)
    assert.equal(useEditorStore.getState().project, before)
    assert.equal(useEditorStore.getState().project.assets.length, 0)
    assert.equal(useEditorStore.getState().lastInsertError, 'The file contains unsafe content')
  })

  it('should preserve the existing asset when hostile replacement is rejected', async () => {
    restoreReader = installFakeFileReader({
      ok: true,
      src: 'data:image/svg+xml,<svg><script>alert(1)</script></svg>',
    })
    reset()
    const project = useEditorStore.getState().project
    const seeded = {
      ...project,
      assets: [
        {
          id: 'a1',
          name: 'logo.png',
          mimeType: 'image/png',
          src: 'data:image/png;base64,xx',
        },
      ],
    }
    useEditorStore.setState({ project: seeded })

    const before = useEditorStore.getState().project

    const result = await useEditorStore
      .getState()
      .replaceAsset('a1', fileStub('hostile.svg', 'image/svg+xml', 100))

    assert.equal(result, false)
    const after = useEditorStore.getState().project
    assert.equal(after, before, 'project reference must be preserved')
    assert.equal(after.assets.length, 1)
    assert.equal(after.assets[0].name, 'logo.png')
    assert.equal(after.assets[0].src, 'data:image/png;base64,xx')
    assert.equal(after.assets[0].mimeType, 'image/png')
    assert.equal(useEditorStore.getState().lastInsertError, 'The file contains unsafe content')
  })

  it('should add a benign asset and persist it', async () => {
    restoreReader = installFakeFileReader({
      ok: true,
      src: 'data:image/png;base64,AA==',
    })
    reset()
    const before = useEditorStore.getState().project

    const result = await useEditorStore
      .getState()
      .addAsset(fileStub('benign.png', 'image/png', 100))

    assert.ok(result)
    assert.equal(result?.name, 'benign.png')
    assert.equal(result?.mimeType, 'image/png')
    assert.equal(result?.src, 'data:image/png;base64,AA==')
    const after = useEditorStore.getState().project
    assert.notEqual(after, before, 'project reference must change')
    assert.equal(after.assets.length, 1)
    assert.equal(after.assets[0].name, 'benign.png')
    assert.equal(useEditorStore.getState().lastInsertError, null)
  })

  it('should remove an asset and unbind its usages', async () => {
    reset()
    const project = useEditorStore.getState().project
    const seeded = {
      ...project,
      assets: [
        {
          id: 'a1',
          name: 'logo.png',
          mimeType: 'image/png',
          src: 'data:image/png;base64,xx',
        },
      ],
    }
    useEditorStore.setState({ project: seeded })

    const result = useEditorStore.getState().removeAsset('a1')

    assert.equal(result, true)
    const after = useEditorStore.getState().project
    assert.equal(after.assets.length, 0)
    assert.equal(useEditorStore.getState().lastInsertError, null)
  })

  it('should replace an asset with a benign file', async () => {
    restoreReader = installFakeFileReader({
      ok: true,
      src: 'data:image/png;base64,BB==',
    })
    reset()
    const project = useEditorStore.getState().project
    const seeded = {
      ...project,
      assets: [
        {
          id: 'a1',
          name: 'logo.png',
          mimeType: 'image/png',
          src: 'data:image/png;base64,xx',
        },
      ],
    }
    useEditorStore.setState({ project: seeded })

    const result = await useEditorStore
      .getState()
      .replaceAsset('a1', fileStub('replacement.png', 'image/png', 100))

    assert.equal(result, true)
    const after = useEditorStore.getState().project
    assert.equal(after.assets.length, 1)
    assert.equal(after.assets[0].name, 'logo.png')
    assert.equal(after.assets[0].src, 'data:image/png;base64,BB==')
    assert.equal(useEditorStore.getState().lastInsertError, null)
  })
})
