import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  syncDropPass,
  syncEmptyPass,
  syncHeightPass,
  syncHoverPass,
  syncSelectionPass,
  type RectSetters,
} from './canvasRectSyncs.ts'
import type { DropIntent } from '../editor/tree.ts'
import type { Node } from '../editor/types.ts'

/** Records every setter call so the passes can be asserted without React. */
function recordingSetters() {
  const calls: Record<string, unknown[]> = {}
  const setters = {} as RectSetters
  for (const name of [
    'setFrameHeight',
    'setOverlay',
    'setBoxModel',
    'setParentOverlay',
    'setHoverRect',
    'setEmptyRects',
    'setGridLines',
    'setSelectedStyles',
    'setDropBox',
  ] as const) {
    calls[name] = []
    ;(setters[name] as (value: unknown) => void) = (value: unknown) => {
      calls[name].push(value)
    }
  }
  return { setters, calls }
}

/** A bridge client that answers from a table and forgets nothing. */
function fakeClient(
  nodes: Record<
    string,
    {
      rect: { top: number; left: number; width: number; height: number }
      styles: Record<string, string>
    } | null
  >,
  doc = { scrollHeight: 900, bodyScrollHeight: 800 },
) {
  const asked: Array<{ nodeId: string; styleProps?: string[] }> = []
  return {
    asked,
    request(nodeId: string, styleProps?: string[]) {
      asked.push({ nodeId, styleProps })
      return Promise.resolve(nodes[nodeId] ?? null)
    },
    requestDoc() {
      return Promise.resolve(doc)
    },
  }
}

/** The passes settle their promises on the microtask queue. */
const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

const rect = { top: 10, left: 20, width: 200, height: 40 }

describe('canvas rect sync passes', () => {
  it('takes the frame height from the taller of the two scroll heights', async () => {
    const { setters, calls } = recordingSetters()
    syncHeightPass(setters, (run) => void run(fakeClient({})))
    await flush()
    assert.deepEqual(calls.setFrameHeight, [900])

    syncHeightPass(
      setters,
      (run) => void run(fakeClient({}, { scrollHeight: 100, bodyScrollHeight: 480 })),
    )
    await flush()
    assert.deepEqual(calls.setFrameHeight, [900, 480])
  })

  it('clears every selection overlay when nothing is selected', () => {
    const { setters, calls } = recordingSetters()
    let measured = 0
    syncSelectionPass(setters, () => void measured++, {
      page: null,
      selectedId: null,
      preview: false,
    })
    assert.equal(measured, 0)
    assert.deepEqual(calls.setOverlay, [null])
    assert.deepEqual(calls.setBoxModel, [null])
    assert.deepEqual(calls.setParentOverlay, [null])
    assert.deepEqual(calls.setGridLines, [null])
    assert.deepEqual(calls.setSelectedStyles, [{}])
  })

  it('clears the selection overlays in the preview too', () => {
    const { setters, calls } = recordingSetters()
    syncSelectionPass(setters, () => {}, { page: null, selectedId: 'n1', preview: true })
    assert.deepEqual(calls.setOverlay, [null])
  })

  it('measures the selection with the style props and the parent outline', async () => {
    const { setters, calls } = recordingSetters()
    const client = fakeClient({
      n1: { rect, styles: { display: 'grid', gridTemplateColumns: '1fr 1fr', columnGap: '8px' } },
      parent1: { rect, styles: {} },
    })
    const page = {
      root: {
        id: 'parent1',
        children: [{ id: 'n1', children: [] }],
      },
    } as unknown as { root: Node }
    syncSelectionPass(setters, (run) => void run(client), {
      page,
      selectedId: 'n1',
      preview: false,
    })
    await flush()

    assert.equal(client.asked[0].nodeId, 'n1')
    assert.ok(client.asked[0].styleProps?.includes('columnGap'))
    assert.equal(client.asked[1].nodeId, 'parent1')
    assert.deepEqual(calls.setOverlay, [rect])
    assert.equal(calls.setSelectedStyles.length, 1)
    assert.ok(calls.setGridLines[0])
    assert.deepEqual(calls.setParentOverlay, [{ rect, name: undefined }])
  })

  it('clears the selection overlays when the bridge cannot measure the node', async () => {
    const { setters, calls } = recordingSetters()
    syncSelectionPass(setters, (run) => void run(fakeClient({})), {
      page: null,
      selectedId: 'n1',
      preview: false,
    })
    await flush()
    assert.deepEqual(calls.setOverlay, [null])
    assert.deepEqual(calls.setParentOverlay, [])
  })

  it('draws the hover outline only for a node other than the selection', async () => {
    const { setters, calls } = recordingSetters()
    syncHoverPass(setters, () => {}, { activeHoverId: null, selectedId: 'n1' })
    syncHoverPass(setters, () => {}, { activeHoverId: 'n1', selectedId: 'n1' })
    assert.deepEqual(calls.setHoverRect, [null, null])

    syncHoverPass(setters, (run) => void run(fakeClient({ n2: { rect, styles: {} } })), {
      activeHoverId: 'n2',
      selectedId: 'n1',
    })
    await flush()
    assert.deepEqual(calls.setHoverRect, [null, null, rect])
  })

  it('lists the empty containers except the selection, and measures nothing in the preview', async () => {
    const { setters, calls } = recordingSetters()
    const page = {
      root: {
        id: 'r',
        type: 'flex',
        children: [
          { id: 'empty1', type: 'flex', children: [] },
          { id: 'empty2', type: 'grid', children: [] },
          { id: 'full', type: 'flex', children: [{ id: 'leaf', type: 'text', children: [] }] },
        ],
      },
    } as unknown as { root: Node }
    syncEmptyPass(setters, (run) => void run(fakeClient({ empty2: { rect, styles: {} } })), {
      page,
      preview: false,
      selectedId: 'empty1',
    })
    await flush()
    assert.deepEqual(calls.setEmptyRects, [[rect]])

    syncEmptyPass(setters, () => {}, { page, preview: true, selectedId: null })
    assert.deepEqual(calls.setEmptyRects, [[rect], []])
  })

  it('computes the drop box only while a drop preview is active', async () => {
    const { setters, calls } = recordingSetters()
    const dropPreview: DropIntent = { targetId: 't1', placement: 'inside', axis: 'vertical' }
    syncDropPass(setters, () => {}, { dropPreview: null, preview: false })
    assert.deepEqual(calls.setDropBox, [null])

    syncDropPass(setters, (run) => void run(fakeClient({ t1: { rect, styles: {} } })), {
      dropPreview,
      preview: false,
    })
    await flush()
    assert.equal(calls.setDropBox.length, 2)
    assert.ok(calls.setDropBox[1])
  })
})
