import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  boxModelFrom,
  canvasOverlayFlags,
  gridLinesFrom,
  parseCssGap,
  readBoxSidesFrom,
} from './canvasMetrics.ts'

const rect = { top: 0, left: 0, width: 800, height: 600 }

describe('canvas measurements from the bridge', () => {
  it('reads a css length, treating junk as zero', () => {
    assert.equal(parseCssGap('12px'), 12)
    assert.equal(parseCssGap('1.5rem'), 1.5)
    assert.equal(parseCssGap('normal'), 0)
    assert.equal(parseCssGap(''), 0)
  })

  it('picks the twelve sides and defaults a missing one to empty', () => {
    const sides = readBoxSidesFrom({ marginTop: '10px', paddingLeft: '2px' })
    assert.equal(sides.marginTop, '10px')
    assert.equal(sides.paddingLeft, '2px')
    assert.equal(sides.marginBottom, '')
  })

  it('builds a box model from the measured sides', () => {
    const model = boxModelFrom(rect, {
      marginTop: '10px',
      paddingLeft: '4px',
    })
    assert.equal(model.margin.top, 10)
    assert.equal(model.padding.left, 4)
  })

  it('returns no guide lines for a node that is not a grid', () => {
    assert.equal(gridLinesFrom(rect, { display: 'flex' }), null)
    assert.equal(gridLinesFrom(rect, { display: 'block', gridTemplateColumns: '1fr 1fr' }), null)
  })

  it('draws guide lines for a grid with resolvable tracks', () => {
    const lines = gridLinesFrom(rect, {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gridTemplateRows: '',
      columnGap: '8px',
      rowGap: '8px',
    })
    assert.ok(lines)
    assert.equal(lines.vertical.length, 1)
  })

  it('draws nothing for a grid with no resolvable tracks', () => {
    assert.equal(
      gridLinesFrom(rect, { display: 'grid', gridTemplateColumns: '', gridTemplateRows: '' }),
      null,
    )
  })
})

describe('canvas overlay flags', () => {
  // the hovered node stands clear of the selection, the way the real
  // measurement pass reports one
  const hover = { top: 300, left: 300, width: 40, height: 40 }
  const selection = { top: 0, left: 0, width: 100, height: 100 }
  const flags = (over: Record<string, unknown> = {}) =>
    canvasOverlayFlags({
      preview: false,
      dropBox: null,
      gridOverlay: true,
      altDown: true,
      hoverRect: hover,
      selectedId: 'a',
      hoveredId: 'b',
      overlay: selection,
      ...over,
    })

  it('shows the guides outside the preview and outside a drag', () => {
    const open = flags()
    assert.equal(open.showGuides, true)
    assert.equal(open.showGridLines, true)
    assert.equal(flags({ preview: true }).showGuides, false)
    assert.equal(flags({ dropBox: { kind: 'inside' } }).showGuides, false)
  })

  it('drops the grid lines when the grid overlay is off', () => {
    assert.equal(flags({ gridOverlay: false }).showGridLines, false)
  })

  it('measures only between the selection and another hovered node', () => {
    assert.equal(flags().measures.length, 2)
    assert.equal(flags({ altDown: false }).measures.length, 0)
    assert.equal(flags({ hoveredId: 'a' }).measures.length, 0)
    // the hovered id only guards the same-node case; the rect gates the readout
    assert.equal(flags({ hoveredId: null }).measures.length, 2)
    assert.equal(flags({ hoverRect: null }).measures.length, 0)
    assert.equal(flags({ overlay: null }).measures.length, 0)
  })
})
