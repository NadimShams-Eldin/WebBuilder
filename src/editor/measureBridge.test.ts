import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  buildDocMeasureRequest,
  buildMeasureRequest,
  createMeasureClient,
  parseMeasureResponse,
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
