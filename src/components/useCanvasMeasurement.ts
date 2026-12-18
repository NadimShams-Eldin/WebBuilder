import { useEffect } from 'react'
import { useDndContext } from '@dnd-kit/core'
import type { BoxModel } from '../editor/boxModel.ts'
import type { IndicatorBox } from '../editor/drop.ts'
import type { DropIntent } from '../editor/tree.ts'
import type { Node } from '../editor/types.ts'
import { useCanvasMessages } from './useCanvasMessages'
import { useCanvasRects } from './useCanvasRects'
import { useMeasureClient } from './useMeasureClient'

export type OverlayRect = { top: number; left: number; width: number; height: number }

export type GridLines = { vertical: number[]; horizontal: number[] }

export type CanvasMessage = {
  source?: string
  type?: string
  id?: string | null
  pageId?: string | null
  alt?: boolean
  x?: number
  y?: number
}

export type CanvasMeasurement = {
  frameEl: HTMLIFrameElement | null
  postToFrame: (message: unknown) => void
  selectedStyles: Record<string, string>
  frameHeight: number
  overlay: OverlayRect | null
  boxModel: BoxModel | null
  parentOverlay: { rect: OverlayRect; name: string } | null
  hoverRect: OverlayRect | null
  hoveredId: string | null
  emptyRects: OverlayRect[]
  gridLines: GridLines | null
  dropBox: IndicatorBox | null
  altDown: boolean
  dragging: boolean
  iframeRef: React.RefObject<HTMLIFrameElement | null>
}

/**
 * What the canvas knows about the document inside the sandboxed iframe.
 *
 * Composed from three hooks with one job each: useMeasureClient owns the
 * postMessage bridge, useCanvasRects keeps the rectangles the overlays draw,
 * and useCanvasMessages interprets what the document posts back.
 */
export function useCanvasMeasurement({
  page,
  selectedId,
  preview,
  previewRef,
  zoom,
  device,
  dropPreview,
  srcDoc,
  onSelect,
  onNavigate,
  onContextMenu,
}: {
  page: { root: Node } | null | undefined
  selectedId: string | null
  preview: boolean
  previewRef: React.RefObject<HTMLIFrameElement | null>
  zoom: number
  device: 'desktop' | 'tablet' | 'phone'
  dropPreview: DropIntent | null
  srcDoc: string
  onSelect: (id: string | null) => void
  onHover: (id: string | null) => void
  onNavigate: (pageId: string) => void
  onContextMenu: (id: string | null, x: number, y: number) => void
}): CanvasMeasurement {
  const { active } = useDndContext()
  const dragging = Boolean(active)
  const client = useMeasureClient(dragging)
  const { frameEl, postToFrame, withMeasure, iframeRef } = client

  const rects = useCanvasRects({
    frameEl,
    withMeasure,
    page,
    selectedId,
    preview,
    dragging,
    dropPreview,
    srcDoc,
    zoom,
    device,
  })

  useCanvasMessages({
    iframeRef,
    preview,
    previewRef,
    zoom,
    pageRootId: page?.root.id,
    onSelect,
    onHover: rects.setHoveredId,
    onNavigate,
    onContextMenu,
    onModifier: rects.setAltDown,
  })

  // the measure client settles its own replies first: a message that answers a
  // pending request must not also be treated as a canvas event
  useEffect(() => {
    const onReply = (event: MessageEvent<CanvasMessage>) => {
      if (event.source !== iframeRef.current?.contentWindow) return
      withMeasure((measure) => measure.handleMessage(event))
    }
    window.addEventListener('message', onReply)
    return () => window.removeEventListener('message', onReply)
  }, [iframeRef, withMeasure])

  return {
    frameEl,
    postToFrame,
    selectedStyles: rects.selectedStyles,
    frameHeight: rects.frameHeight,
    overlay: rects.overlay,
    boxModel: rects.boxModel,
    parentOverlay: rects.parentOverlay,
    hoverRect: rects.hoverRect,
    hoveredId: rects.hoveredId,
    emptyRects: rects.emptyRects,
    gridLines: rects.gridLines,
    dropBox: rects.dropBox,
    altDown: rects.altDown,
    dragging,
    iframeRef,
  }
}
