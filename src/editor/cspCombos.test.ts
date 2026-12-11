import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { pageRuntimeScriptCombos } from './render.ts'
import { MODAL_SCRIPT_BODY } from './blockInteractions.ts'
import { CAROUSEL_SCRIPT_BODY } from './blockInteractions.ts'

const sha = (value: string) =>
  `sha256-${createHash('sha256').update(value, 'utf8').digest('base64')}`

describe('csp combos', () => {
  it('covers every runtime script the renderer can emit', () => {
    const combos = pageRuntimeScriptCombos()
    // Currently: ANIMATION_SCRIPT_BODY, INTERACTION_SCRIPT_BODY, MODAL_SCRIPT_BODY = 3 bodies
    // Combos = 2^3 - 1 = 7 (all non-empty subsets)
    assert.ok(combos.length >= 7, `expected at least 7 combos, got ${combos.length}`)
    const conf = readFileSync('docker/security-headers.conf', 'utf8')
    const hashes = new Set([...conf.matchAll(/'(sha256-[A-Za-z0-9+/=]+)'/g)].map((m) => m[1]))
    for (const combo of combos) {
      assert.ok(hashes.has(sha(combo)), `missing hash for combo: ${combo.slice(0, 40)}...`)
    }
  })

  it('MODAL_SCRIPT_BODY is valid JavaScript', () => {
    assert.doesNotThrow(() => new Function(MODAL_SCRIPT_BODY))
  })

  it('CAROUSEL_SCRIPT_BODY is valid JavaScript', () => {
    assert.doesNotThrow(() => new Function(CAROUSEL_SCRIPT_BODY))
  })
})
