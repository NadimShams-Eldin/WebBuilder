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

type Pending<T> = { resolve: (value: T) => void }

export function createMeasureClient(post: (message: unknown) => void) {
  const pending = new Map<string, Pending<unknown>>()

  const settle = (requestId: string, value: unknown) => {
    const entry = pending.get(requestId)
    if (!entry) return false
    pending.delete(requestId)
    entry.resolve(value)
    return true
  }

  return {
    request(nodeId: string, styleProps?: string[]): Promise<MeasuredNode | null> {
      const requestId = nextMeasureRequestId()
      const promise = new Promise<MeasuredNode | null>((resolve) => {
        pending.set(requestId, { resolve: resolve as (value: unknown) => void })
      })
      post(buildMeasureRequest(requestId, nodeId, styleProps))
      return promise
    },

    requestDoc(): Promise<{ scrollHeight: number; bodyScrollHeight: number } | null> {
      const requestId = nextMeasureRequestId()
      const promise = new Promise<{ scrollHeight: number; bodyScrollHeight: number } | null>(
        (resolve) => {
          pending.set(requestId, { resolve: resolve as (value: unknown) => void })
        },
      )
      post(buildDocMeasureRequest(requestId))
      return promise
    },

    /** Feeds a window message event; returns true when it resolved a pending request. */
    handleMessage(event: { data: unknown }): boolean {
      const parsed = parseMeasureResponse(event.data)
      if (!parsed) return false
      if (parsed.type !== 'measure') return false
      if (!settle(parsed.requestId, parsed.doc ? parsed.doc : parsed.rect ? parsed : null)) {
        return false
      }
      return true
    },
  }
}
