export const PARENT_SOURCE = 'qitma-parent'
export const CANVAS_SOURCE = 'qitma-canvas'

export type MeasureRect = { top: number; left: number; width: number; height: number }

export type MeasureRequest = {
  source: typeof PARENT_SOURCE
  type: 'measure'
  requestId: string
  nodeId: string
  styleProps?: string[]
}

export type MeasureDocRequest = {
  source: typeof PARENT_SOURCE
  type: 'measure-doc'
  requestId: string
}

/** The facts a canvas hit-test reply carries: which node was hit, its measured
 *  box, and the axis/direction the parent needs to place the drop. The parent
 *  resolves them (see `intentFromHit` in drop.ts) — no geometry crosses the
 *  bridge as a decision. */
export type CanvasHit = {
  nodeId: string
  isContainer: boolean
  rect: MeasureRect
  axis: 'vertical' | 'horizontal'
  rtl: boolean
}

export type HitTestRequest = {
  source: typeof PARENT_SOURCE
  type: 'hit-test'
  requestId: string
  x: number
  y: number
}

export type HitTestResponse = {
  source: typeof CANVAS_SOURCE
  type: 'hit-test'
  requestId: string
  hit: CanvasHit | null
}

export type ScrubRequest = {
  source: typeof PARENT_SOURCE
  type: 'scrub'
  nodes: Array<{ nodeId: string; style: Record<string, string> }>
}

export type ClearScrubRequest = {
  source: typeof PARENT_SOURCE
  type: 'scrub-clear'
}

export type MeasureResponse = {
  source: typeof CANVAS_SOURCE
  type: 'measure'
  requestId: string
  ok: boolean
  rect: MeasureRect | null
  styles: Record<string, string>
  doc: { scrollHeight: number; bodyScrollHeight: number } | null
}

export type MeasuredNode = { rect: MeasureRect; styles: Record<string, string> }

let requestSeq = 0

export function nextMeasureRequestId(): string {
  requestSeq += 1
  return `m${requestSeq.toString(36)}`
}

/** CSSOM getPropertyValue only accepts kebab-case names; the editor speaks
 *  camelCase (gridTemplateColumns), so the bridge translates both ways. */
export function toCssProperty(prop: string): string {
  return prop.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)
}

export function toCamelProperty(prop: string): string {
  return prop.replace(/-([a-z])/g, (_match, letter: string) => letter.toUpperCase())
}

function toCamelKeys(styles: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(styles)) out[toCamelProperty(key)] = value
  return out
}

export function buildMeasureRequest(
  requestId: string,
  nodeId: string,
  styleProps?: string[],
): MeasureRequest {
  return {
    source: PARENT_SOURCE,
    type: 'measure',
    requestId,
    nodeId,
    styleProps: styleProps?.map(toCssProperty),
  }
}

export function buildDocMeasureRequest(requestId: string): MeasureDocRequest {
  return { source: PARENT_SOURCE, type: 'measure-doc', requestId }
}

/** Asks the canvas document which node sits under a point (drop hit-testing). */
export function buildHitTestRequest(requestId: string, x: number, y: number): HitTestRequest {
  return { source: PARENT_SOURCE, type: 'hit-test', requestId, x, y }
}

/** Poses a set of nodes with inline styles (the timeline scrub). */
export function buildScrubRequest(nodes: ScrubRequest['nodes']): ScrubRequest {
  return { source: PARENT_SOURCE, type: 'scrub', nodes }
}

/** Removes the styles a previous scrub request applied. */
export function buildClearScrubRequest(): ClearScrubRequest {
  return { source: PARENT_SOURCE, type: 'scrub-clear' }
}

export type PreviewStyleRequest = {
  source: typeof PARENT_SOURCE
  type: 'preview-style'
  nodeId: string
  style: Record<string, string>
}

export type ClearPreviewRequest = {
  source: typeof PARENT_SOURCE
  type: 'preview-clear'
  nodeId: string
}

/** Applies a temporary inline style inside the canvas document (guide drag preview). */
export function buildPreviewStyleRequest(
  nodeId: string,
  style: Record<string, string>,
): PreviewStyleRequest {
  return { source: PARENT_SOURCE, type: 'preview-style', nodeId, style }
}

/** Removes the temporary inline style applied by a previous preview request. */
export function buildClearPreviewRequest(nodeId: string): ClearPreviewRequest {
  return { source: PARENT_SOURCE, type: 'preview-clear', nodeId }
}

export function parseMeasureResponse(data: unknown): MeasureResponse | null {
  if (!data || typeof data !== 'object') return null
  const value = data as Partial<MeasureResponse>
  if (value.source !== CANVAS_SOURCE || value.type !== 'measure') return null
  if (typeof value.requestId !== 'string' || !value.requestId) return null
  const rect = value.rect
  if (rect !== null && rect !== undefined) {
    if (typeof rect !== 'object') return null
    const { top, left, width, height } = rect as MeasureRect
    if (
      typeof top !== 'number' ||
      typeof left !== 'number' ||
      typeof width !== 'number' ||
      typeof height !== 'number'
    ) {
      return null
    }
  }
  const styles = value.styles && typeof value.styles === 'object' ? value.styles : {}
  return {
    source: CANVAS_SOURCE,
    type: 'measure',
    requestId: value.requestId,
    ok: value.ok === true,
    rect: rect ?? null,
    styles: toCamelKeys(styles),
    doc: value.doc ?? null,
  }
}

type PendingKind = 'measure' | 'measure-doc' | 'hit-test'
type Pending<T> = { resolve: (value: T) => void; kind: PendingKind }

/** Reads a hit-test reply: the measured facts, or null when the canvas found
 *  nothing at the point. Anything malformed is refused (null), so a broken
 *  reply never becomes a broken drop. */
export function parseHitTestResponse(data: unknown): HitTestResponse | null {
  if (!data || typeof data !== 'object') return null
  const value = data as Partial<HitTestResponse>
  if (value.source !== CANVAS_SOURCE || value.type !== 'hit-test') return null
  if (typeof value.requestId !== 'string' || !value.requestId) return null
  const hit = value.hit
  if (hit === null || hit === undefined) {
    return { source: CANVAS_SOURCE, type: 'hit-test', requestId: value.requestId, hit: null }
  }
  const rect = hit.rect as MeasureRect | undefined
  const numbers =
    rect &&
    typeof rect === 'object' &&
    typeof rect.top === 'number' &&
    typeof rect.left === 'number' &&
    typeof rect.width === 'number' &&
    typeof rect.height === 'number'
  if (!hit || !numbers || typeof hit.nodeId !== 'string' || !hit.nodeId) return null
  if (typeof hit.isContainer !== 'boolean' || typeof hit.rtl !== 'boolean') return null
  if (hit.axis !== 'vertical' && hit.axis !== 'horizontal') return null
  return {
    source: CANVAS_SOURCE,
    type: 'hit-test',
    requestId: value.requestId,
    hit: {
      nodeId: hit.nodeId,
      isContainer: hit.isContainer,
      rect: { top: rect.top, left: rect.left, width: rect.width, height: rect.height },
      axis: hit.axis,
      rtl: hit.rtl,
    },
  }
}

export function createMeasureClient(post: (message: unknown) => void) {
  const pending = new Map<string, Pending<unknown>>()

  /** A reply settles only the request of its own type: a measure answer can
   *  never resolve a hit-test promise (they share the request-id space). */
  const settle = (requestId: string, value: unknown, kind: PendingKind) => {
    const entry = pending.get(requestId)
    if (!entry || entry.kind !== kind) return false
    pending.delete(requestId)
    entry.resolve(value)
    return true
  }

  return {
    request(nodeId: string, styleProps?: string[]): Promise<MeasuredNode | null> {
      const requestId = nextMeasureRequestId()
      const promise = new Promise<MeasuredNode | null>((resolve) => {
        pending.set(requestId, { resolve: resolve as (value: unknown) => void, kind: 'measure' })
      })
      post(buildMeasureRequest(requestId, nodeId, styleProps))
      return promise
    },

    requestDoc(): Promise<{ scrollHeight: number; bodyScrollHeight: number } | null> {
      const requestId = nextMeasureRequestId()
      const promise = new Promise<{ scrollHeight: number; bodyScrollHeight: number } | null>(
        (resolve) => {
          pending.set(requestId, {
            resolve: resolve as (value: unknown) => void,
            kind: 'measure-doc',
          })
        },
      )
      post(buildDocMeasureRequest(requestId))
      return promise
    },

    /** Asks which canvas node sits under a point; null when none was found. */
    hitTest(x: number, y: number): Promise<CanvasHit | null> {
      const requestId = nextMeasureRequestId()
      const promise = new Promise<CanvasHit | null>((resolve) => {
        pending.set(requestId, { resolve: resolve as (value: unknown) => void, kind: 'hit-test' })
      })
      post(buildHitTestRequest(requestId, x, y))
      return promise
    },

    /** Feeds a window message event; returns true when it resolved a pending request. */
    handleMessage(event: { data: unknown }): boolean {
      const hit = parseHitTestResponse(event.data)
      if (hit && settle(hit.requestId, hit.hit, 'hit-test')) return true
      const parsed = parseMeasureResponse(event.data)
      if (!parsed) return false
      if (parsed.type !== 'measure') return false
      const kind: PendingKind = parsed.doc ? 'measure-doc' : 'measure'
      if (!settle(parsed.requestId, parsed.doc ? parsed.doc : parsed.rect ? parsed : null, kind)) {
        return false
      }
      return true
    },
  }
}
