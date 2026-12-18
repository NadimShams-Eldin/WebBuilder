import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { resolveCanvasFrameRole } from './canvasFrameRole.ts'

describe('resolveCanvasFrameRole', () => {
  it('returns editor for the editor frame window', () => {
    const editor = {} as Window
    assert.equal(resolveCanvasFrameRole(editor, editor, null, false), 'editor')
  })

  it('returns preview for the preview frame window in preview mode', () => {
    const preview = {} as Window
    assert.equal(resolveCanvasFrameRole(preview, null, preview, true), 'preview')
  })

  it('rejects the preview frame window outside preview mode', () => {
    const preview = {} as Window
    assert.equal(resolveCanvasFrameRole(preview, null, preview, false), null)
  })

  it('rejects an unknown or missing message source', () => {
    const stranger = {} as Window
    assert.equal(resolveCanvasFrameRole(stranger, null, null, true), null)
    assert.equal(resolveCanvasFrameRole(null, null, null, true), null)
  })
})
