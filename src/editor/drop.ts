import type { CanvasHit } from './measureBridge.ts'
import type { DropIntent, DropPlacement } from './tree.ts'

/** The drop a hit resolves to: the node the point landed on, placed beside or
 *  inside it. Pure — the canvas document measures the facts, this decides. */
export function intentFromHit(
  hit: CanvasHit | null,
  x: number,
  y: number,
  rootId: string,
): DropIntent {
  const fallback: DropIntent = {
    targetId: rootId,
    placement: 'inside',
    axis: 'vertical',
    rtl: true,
  }
  if (!hit || hit.nodeId === rootId) return fallback
  return {
    targetId: hit.nodeId,
    placement: placementFromPoint(hit.rect, x, y, hit.isContainer, hit.axis, hit.rtl),
    axis: hit.axis,
    rtl: hit.rtl,
  }
}

export type RectLike = {
  top: number
  left: number
  width: number
  height: number
}

export type DropAxis = 'vertical' | 'horizontal'

const CONTAINER_EDGE = 0.28

export function placementFromPoint(
  rect: RectLike,
  x: number,
  y: number,
  isContainer: boolean,
  axis: DropAxis = 'vertical',
  rtl = true,
): DropPlacement {
  const width = rect.width || 1
  const height = rect.height || 1

  if (axis === 'horizontal') {
    const t = (x - rect.left) / width
    if (isContainer && t >= CONTAINER_EDGE && t <= 1 - CONTAINER_EDGE) return 'inside'
    if (rtl) return t > 0.5 ? 'before' : 'after'
    return t < 0.5 ? 'before' : 'after'
  }

  const t = (y - rect.top) / height
  if (isContainer && t >= CONTAINER_EDGE && t <= 1 - CONTAINER_EDGE) return 'inside'
  return t < 0.5 ? 'before' : 'after'
}

export function axisFromComputed(style: { display: string; flexDirection: string }): DropAxis {
  const row = style.flexDirection === 'row' || style.flexDirection === 'row-reverse'
  if ((style.display === 'flex' || style.display === 'inline-flex') && row) {
    return 'horizontal'
  }
  return 'vertical'
}

export type IndicatorBox = {
  top: number
  left: number
  width: number
  height: number
  kind: 'line' | 'inside'
}

export function indicatorBox(
  rect: RectLike,
  placement: DropPlacement,
  axis: DropAxis = 'vertical',
  rtl = true,
): IndicatorBox {
  const thickness = 3
  if (placement === 'inside') {
    return {
      top: rect.top,
      left: rect.left,
      width: Math.max(rect.width, 1),
      height: Math.max(rect.height, 1),
      kind: 'inside',
    }
  }
  if (axis === 'horizontal') {
    const atStart = placement === 'before' ? rtl : !rtl
    return {
      top: rect.top,
      left: atStart ? rect.left + rect.width - thickness : rect.left,
      width: thickness,
      height: Math.max(rect.height, 1),
      kind: 'line',
    }
  }
  return {
    top: placement === 'before' ? rect.top : rect.top + rect.height - thickness,
    left: rect.left,
    width: Math.max(rect.width, 1),
    height: thickness,
    kind: 'line',
  }
}

export function clientToIframePoint(
  iframe: HTMLIFrameElement,
  clientX: number,
  clientY: number,
): { x: number; y: number } {
  const rect = iframe.getBoundingClientRect()
  const width = rect.width || 1
  const height = rect.height || 1
  return {
    x: ((clientX - rect.left) / width) * iframe.clientWidth,
    y: ((clientY - rect.top) / height) * iframe.clientHeight,
  }
}
