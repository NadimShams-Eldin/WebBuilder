import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  CANVAS_DOC_DEBOUNCE_MS,
  remainingCanvasDebounce,
  shouldRebuildCanvas,
} from './canvasDoc.ts'

describe('canvas document debounce', () => {
  it('rebuilds immediately when nothing has been edited', () => {
    assert.equal(shouldRebuildCanvas(1000, 0), true)
    assert.equal(shouldRebuildCanvas(1000, Number.NaN), true)
  })

  it('holds the rebuild while the typing burst continues', () => {
    const editedAt = 1000
    assert.equal(shouldRebuildCanvas(1000 + CANVAS_DOC_DEBOUNCE_MS - 1, editedAt), false)
    assert.equal(shouldRebuildCanvas(1000 + CANVAS_DOC_DEBOUNCE_MS, editedAt), true)
    assert.equal(shouldRebuildCanvas(1000 + CANVAS_DOC_DEBOUNCE_MS + 1, editedAt), true)
  })

  it('reports how much of the window is left', () => {
    assert.equal(remainingCanvasDebounce(1000, 900), CANVAS_DOC_DEBOUNCE_MS - 100)
    assert.equal(remainingCanvasDebounce(2000, 900), 0)
    assert.equal(remainingCanvasDebounce(2000, 0), 0)
  })
})
