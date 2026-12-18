import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { addAssetToProject, MAX_ASSET_SRC_CHARS } from './assets.ts'
import { createProject } from './createProject.ts'
import { parseProjectJson, sanitizeProject } from './projectJson.ts'
import {
  estimateProjectBytes,
  loadPersistedSession,
  parsePersistedSession,
  PROJECT_STORAGE_KEY,
  savePersistedSession,
  serializeSession,
} from './persist.ts'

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
  it('should load a legacy trusted session as untrusted when trustVersion is missing', () => {
    const project = createProject('legacy')
    const activePageId = project.pages[0]?.id ?? null
    const raw = JSON.stringify({ project, activePageId, trusted: true })

    const parsed = parsePersistedSession(raw)

    assert.ok(parsed)
    assert.deepEqual(parsed.project, sanitizeProject(project))
    assert.equal(parsed.activePageId, activePageId)
    assert.equal(parsed.trusted, false)
  })

  it('should load a session as untrusted when trustVersion is unknown', () => {
    const project = createProject('unknown version')
    const activePageId = project.pages[0]?.id ?? null
    const raw = JSON.stringify({ project, activePageId, trusted: true, trustVersion: 999 })

    const parsed = parsePersistedSession(raw)

    assert.ok(parsed)
    assert.deepEqual(parsed.project, sanitizeProject(project))
    assert.equal(parsed.activePageId, activePageId)
    assert.equal(parsed.trusted, false)
  })

  it('should serialize the current trust version and restore a trusted session when the envelope is current', () => {
    const project = createProject('current trusted')
    const activePageId = project.pages[0]?.id ?? null

    const stored = serializeSession({ project, activePageId, trusted: true })
    const envelope = JSON.parse(stored) as { trustVersion?: unknown }
    const parsed = parsePersistedSession(stored)

    assert.equal(envelope.trustVersion, 1)
    assert.ok(parsed)
    assert.equal(parsed.trusted, true)
  })

  it('should preserve untrusted status for a current-version session when trusted is false', () => {
    const project = createProject('current untrusted')
    const activePageId = project.pages[0]?.id ?? null

    const stored = serializeSession({ project, activePageId, trusted: false })
    const envelope = JSON.parse(stored) as { trustVersion?: unknown }
    const parsed = parsePersistedSession(stored)

    assert.equal(envelope.trustVersion, 1)
    assert.ok(parsed)
    assert.equal(parsed.trusted, false)
  })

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
