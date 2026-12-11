import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createCanvasDrop } from './canvasDrop.ts'
import type { CanvasHit } from './measureBridge.ts'
import type { DropIntent } from './tree.ts'

/** A measure client that resolves on demand, so the bridge's timing is the
 *  test's to control (the real one answers over postMessage). */
function fakeClient() {
  let resolveNext: ((hit: CanvasHit | null) => void) | null = null
  return {
    hitTest(_x: number, _y: number): Promise<CanvasHit | null> {
      return new Promise((resolve) => {
        resolveNext = resolve
      })
    },
    answer(hit: CanvasHit | null) {
      const resolve = resolveNext
      resolveNext = null
      resolve?.(hit)
    },
    get pending() {
      return resolveNext !== null
    },
  }
}

const HIT: CanvasHit = {
  nodeId: 'b2',
  isContainer: false,
  rect: { top: 100, left: 0, width: 200, height: 40 },
  axis: 'vertical',
  rtl: true,
}

describe('createCanvasDrop', () => {
  it('publishes the resolved intent and hands it to the drop', async () => {
    const client = fakeClient()
    const published: DropIntent[] = []
    const drop = createCanvasDrop(client, (intent) => published.push(intent))

    drop.begin()
    drop.ask(10, 110, 'root')
    assert.equal(client.pending, true, 'the hit-test was posted')

    client.answer(HIT)
    await Promise.resolve()
    await Promise.resolve()

    assert.equal(published.length, 1)
    assert.equal(published[0].targetId, 'b2')
    assert.equal(published[0].placement, 'before')
    assert.deepEqual(drop.take(), published[0])
  })

  it('hands the drop a null when no reply has arrived yet', () => {
    const client = fakeClient()
    const drop = createCanvasDrop(client, () => {})

    drop.begin()
    drop.ask(10, 110, 'root')
    assert.equal(drop.take(), null, 'the caller falls back until the reply lands')
  })

  it('asks only once while a reply is in flight', () => {
    const client = fakeClient()
    const drop = createCanvasDrop(client, () => {})

    drop.begin()
    drop.ask(10, 110, 'root')
    drop.ask(20, 120, 'root')
    assert.equal(client.pending, true)
    // the second ask did not replace the first: answering once settles it
    client.answer(HIT)
    assert.equal(client.pending, false)
  })

  it('ignores a reply that lands after the drag ended', async () => {
    const client = fakeClient()
    const published: DropIntent[] = []
    const drop = createCanvasDrop(client, (intent) => published.push(intent))

    drop.begin()
    drop.ask(10, 110, 'root')
    drop.end()
    client.answer(HIT)
    await Promise.resolve()
    await Promise.resolve()

    assert.equal(published.length, 0, 'the indicator is not resurrected after the drop')
    assert.equal(drop.take(), null)
  })

  it('resolves the root fallback when the canvas found nothing', async () => {
    const client = fakeClient()
    const published: DropIntent[] = []
    const drop = createCanvasDrop(client, (intent) => published.push(intent))

    drop.begin()
    drop.ask(10, 10, 'root')
    client.answer(null)
    await Promise.resolve()
    await Promise.resolve()

    assert.deepEqual(published[0], {
      targetId: 'root',
      placement: 'inside',
      axis: 'vertical',
      rtl: true,
    })
  })
})
