import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  buildDocMeasureRequest,
  buildMeasureRequest,
  buildScrubRequest,
  createMeasureClient,
  parseHitTestResponse,
  parseMeasureResponse,
  type CanvasHit,
  type MeasureResponse,
} from './measureBridge.ts'

const BOX_STYLE_PROPS = [
  'display',
  'margin-top',
  'margin-right',
  'margin-bottom',
  'margin-left',
  'padding-top',
  'padding-right',
  'padding-bottom',
  'padding-left',
  'border-top-width',
  'border-right-width',
  'border-bottom-width',
  'border-left-width',
]

function response(overrides: Partial<MeasureResponse> = {}): MeasureResponse {
  return {
    source: 'qitma-canvas',
    type: 'measure',
    requestId: 'r1',
    ok: true,
    rect: { top: 1, left: 2, width: 3, height: 4 },
    styles: {},
    doc: null,
    ...overrides,
  }
}

describe('buildMeasureRequest', () => {
  it('targets the canvas with a request id and style props', () => {
    const request = buildMeasureRequest('r1', 'n_1', BOX_STYLE_PROPS)
    assert.equal(request.source, 'qitma-parent')
    assert.equal(request.type, 'measure')
    assert.equal(request.requestId, 'r1')
    assert.equal(request.nodeId, 'n_1')
    assert.deepEqual(request.styleProps, BOX_STYLE_PROPS)
  })

  it('builds a document measurement request', () => {
    const request = buildDocMeasureRequest('r2')
    assert.equal(request.type, 'measure-doc')
    assert.equal(request.requestId, 'r2')
  })

  it('asks the canvas with css property names, not camelCase', () => {
    const request = buildMeasureRequest('r1', 'n_1', ['display', 'gridTemplateColumns'])
    assert.deepEqual(request.styleProps, ['display', 'grid-template-columns'])
  })
})

describe('parseMeasureResponse', () => {
  it('accepts a well-formed canvas response', () => {
    const parsed = parseMeasureResponse(response())
    assert.ok(parsed)
    assert.equal(parsed?.requestId, 'r1')
    assert.equal(parsed?.rect?.width, 3)
  })

  it('reports styles back with camelCase keys', () => {
    const parsed = parseMeasureResponse(
      response({
        styles: { display: 'grid', 'grid-template-columns': '1fr 1fr', 'column-gap': '8px' },
      }),
    )
    assert.ok(parsed)
    assert.deepEqual(parsed.styles, {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      columnGap: '8px',
    })
  })

  it('rejects foreign or malformed payloads', () => {
    assert.equal(parseMeasureResponse(null), null)
    assert.equal(parseMeasureResponse('nope'), null)
    assert.equal(parseMeasureResponse({ source: 'evil', type: 'measure', requestId: 'r1' }), null)
    assert.equal(
      parseMeasureResponse({ source: 'qitma-canvas', type: 'other', requestId: 'r1' }),
      null,
    )
    assert.equal(
      parseMeasureResponse({
        source: 'qitma-canvas',
        type: 'measure',
        requestId: 'r1',
        rect: 'big',
      }),
      null,
    )
  })
})

describe('createMeasureClient', () => {
  function setup() {
    const sent: Array<Record<string, unknown>> = []
    const client = createMeasureClient((message) => sent.push(message as Record<string, unknown>))
    return { sent, client }
  }

  it('posts a request and resolves on the matching response', async () => {
    const { sent, client } = setup()
    const pending = client.request('n_1', ['display'])
    assert.equal(sent.length, 1)
    assert.equal(sent[0].nodeId, 'n_1')

    const requestId = String(sent[0].requestId)
    const handled = client.handleMessage({
      data: response({ requestId, styles: { display: 'grid' } }),
    })
    assert.equal(handled, true)
    const measured = await pending
    assert.equal(measured?.rect?.width, 3)
    assert.equal(measured?.styles.display, 'grid')
  })

  it('reads multi-word style props through the client', async () => {
    const { sent, client } = setup()
    const pending = client.request('n_1', ['display', 'gridTemplateColumns'])
    assert.deepEqual(sent[0].styleProps, ['display', 'grid-template-columns'])
    const requestId = String(sent[0].requestId)
    client.handleMessage({
      data: response({
        requestId,
        styles: { 'grid-template-columns': '636px 636px', display: 'grid' },
      }),
    })
    const measured = await pending
    assert.deepEqual(measured?.styles, {
      gridTemplateColumns: '636px 636px',
      display: 'grid',
    })
  })

  it('ignores responses for another request id', async () => {
    const { sent, client } = setup()
    const pending = client.request('n_1')
    const requestId = String(sent[0].requestId)
    assert.equal(client.handleMessage({ data: response({ requestId: 'other' }) }), false)
    client.handleMessage({ data: response({ requestId, ok: false, rect: null }) })
    const measured = await pending
    assert.equal(measured, null)
  })

  it('resolves document measurements', async () => {
    const { sent, client } = setup()
    const pending = client.requestDoc()
    const requestId = String(sent[0].requestId)
    client.handleMessage({
      data: response({ requestId, doc: { scrollHeight: 900, bodyScrollHeight: 880 } }),
    })
    const measured = await pending
    assert.equal(measured?.scrollHeight, 900)
  })

  it('resolves null when the node is missing', async () => {
    const { sent, client } = setup()
    const pending = client.request('gone')
    const requestId = String(sent[0].requestId)
    client.handleMessage({ data: response({ requestId, ok: false, rect: null }) })
    assert.equal(await pending, null)
  })
})

const HIT: CanvasHit = {
  nodeId: 'b2',
  isContainer: false,
  rect: { top: 10, left: 20, width: 100, height: 40 },
  axis: 'vertical',
  rtl: true,
}

describe('the hit-test round trip', () => {
  it('carries a point and resolves the measured hit', async () => {
    const sent: Array<Record<string, unknown>> = []
    const client = createMeasureClient((message) => sent.push(message as Record<string, unknown>))
    const pending = client.hitTest(30, 44)
    const request = sent[0]
    assert.equal(request.type, 'hit-test')
    assert.equal(request.x, 30)
    assert.equal(request.y, 44)
    const requestId = String(request.requestId)
    assert.equal(
      client.handleMessage({
        data: { source: 'qitma-canvas', type: 'hit-test', requestId, hit: HIT },
      }),
      true,
    )
    assert.deepEqual(await pending, HIT)
  })

  it('resolves null when the canvas found nothing at the point', async () => {
    const sent: Array<Record<string, unknown>> = []
    const client = createMeasureClient((message) => sent.push(message as Record<string, unknown>))
    const pending = client.hitTest(0, 0)
    const requestId = String(sent[0].requestId)
    client.handleMessage({
      data: { source: 'qitma-canvas', type: 'hit-test', requestId, hit: null },
    })
    assert.equal(await pending, null)
  })

  it('ignores a reply with the wrong shape or the wrong source', async () => {
    const sent: Array<Record<string, unknown>> = []
    const client = createMeasureClient((message) => sent.push(message as Record<string, unknown>))
    client.hitTest(5, 5)
    const requestId = String(sent[0].requestId)
    const broken = { ...HIT, rect: { top: '10', left: 20, width: 100, height: 40 } }
    // a malformed rect is refused, so the request stays pending rather than
    // resolving a broken hit
    assert.equal(
      client.handleMessage({
        data: { source: 'qitma-canvas', type: 'hit-test', requestId, hit: broken },
      }),
      false,
    )
    // a measure reply can never settle a hit-test request
    assert.equal(
      client.handleMessage({
        data: { source: 'qitma-canvas', type: 'measure', requestId, hit: HIT },
      }),
      false,
    )
    // the parent's own echo is not the canvas's answer
    assert.equal(
      client.handleMessage({
        data: { source: 'qitma-parent', type: 'hit-test', requestId, hit: HIT },
      }),
      false,
    )
  })

  it('spells the scrub message for a set of nodes', () => {
    assert.deepEqual(
      buildScrubRequest([{ nodeId: 'n1', style: { animation: 'none', opacity: '0.5' } }]),
      {
        source: 'qitma-parent',
        type: 'scrub',
        nodes: [{ nodeId: 'n1', style: { animation: 'none', opacity: '0.5' } }],
      },
    )
  })

  it('drops a hit whose reply is malformed or mistyped', () => {
    const broken = { ...HIT, rect: { top: '10', left: 20, width: 100, height: 40 } }
    assert.equal(
      parseHitTestResponse({
        source: 'qitma-canvas',
        type: 'hit-test',
        requestId: 'r9',
        hit: broken,
      }),
      null,
    )
    assert.equal(
      parseHitTestResponse({ source: 'qitma-canvas', type: 'nope', requestId: 'r9', hit: HIT }),
      null,
    )
  })
})
