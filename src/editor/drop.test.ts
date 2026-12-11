import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { intentFromHit, placementFromPoint } from './drop.ts'
import type { CanvasHit } from './measureBridge.ts'

function hit(overrides: Partial<CanvasHit> = {}): CanvasHit {
  return {
    nodeId: 'b2',
    isContainer: false,
    rect: { top: 100, left: 50, width: 200, height: 40 },
    axis: 'vertical',
    rtl: true,
    ...overrides,
  }
}

describe('intentFromHit', () => {
  it('places the drop beside the node the point landed on', () => {
    // the top half of a 100..140 box
    const intent = intentFromHit(hit(), 50, 110, 'root')
    assert.deepEqual(intent, {
      targetId: 'b2',
      placement: 'before',
      axis: 'vertical',
      rtl: true,
    })
    // the bottom half
    assert.equal(intentFromHit(hit(), 50, 135, 'root').placement, 'after')
  })

  it('drops inside a container when the point is in its middle band', () => {
    assert.equal(intentFromHit(hit({ isContainer: true }), 50, 120, 'root').placement, 'inside')
  })

  it('reads the axis and direction the canvas measured', () => {
    const intent = intentFromHit(
      hit({ axis: 'horizontal', rtl: false, rect: { top: 0, left: 0, width: 200, height: 40 } }),
      40,
      10,
      'root',
    )
    assert.equal(intent.axis, 'horizontal')
    assert.equal(intent.rtl, false)
    // ltr: the left half is 'before'
    assert.equal(intent.placement, 'before')
  })

  it('falls back to the root when the canvas found nothing', () => {
    assert.deepEqual(intentFromHit(null, 10, 10, 'root'), {
      targetId: 'root',
      placement: 'inside',
      axis: 'vertical',
      rtl: true,
    })
  })

  it('never targets the root itself, whatever the canvas reports', () => {
    assert.deepEqual(intentFromHit(hit({ nodeId: 'root' }), 50, 110, 'root'), {
      targetId: 'root',
      placement: 'inside',
      axis: 'vertical',
      rtl: true,
    })
  })
})

describe('placementFromPoint', () => {
  it('reads before and after from the halves of the box', () => {
    const rect = { top: 0, left: 0, width: 10, height: 10 }
    assert.equal(placementFromPoint(rect, 5, 2, false), 'before')
    assert.equal(placementFromPoint(rect, 5, 8, false), 'after')
  })
})
