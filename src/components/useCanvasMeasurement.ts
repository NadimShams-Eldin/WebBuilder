import { useCallback, useEffect, useState } from 'react'
import { useDndContext } from '@dnd-kit/core'
import { boxModelFromRect, readBoxSides, type BoxModel } from '../editor/boxModel.ts'
import { collectEmptyContainerIds, gridOverlayLines } from '../editor/canvasGuides.ts'
import { indicatorBox, type IndicatorBox } from '../editor/drop.ts'
import type { MeasuredNode } from '../editor/measureBridge.ts'
import { findParent, type DropIntent } from '../editor/tree.ts'
import type { Node } from '../editor/types.ts'
import { useCanvasMessages } from './useCanvasMessages'
import { useMeasureClient } from './useMeasureClient'

/** What the canvas asks the shell to do when the document sends an event. */
export type CanvasActions = {
  onSelect: (id: string | null) => void
  onHover: (id: string | null) => void
  onNavigate: (pageId: string) => void
  onContextMenu: (id: string | null, x: number, y: number) => void
}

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

const MEASURE_STYLE_PROPS = [
  'display',
  'marginTop',
  'marginRight',
  'marginBottom',
  'marginLeft',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'borderTopWidth',
  'borderRightWidth',
  'borderBottomWidth',
  'borderLeftWidth',
  'gridTemplateColumns',
  'gridTemplateRows',
  'columnGap',
  'rowGap',
]

const ZERO_BOX_SIDES = {
  margin: { top: 0, right: 0, bottom: 0, left: 0 },
  padding: { top: 0, right: 0, bottom: 0, left: 0 },
  border: { top: 0, right: 0, bottom: 0, left: 0 },
}

function parseGap(value: string): number {
  const n = Number.parseFloat(value)
  return Number.isFinite(n) ? n : 0
}

function readSides(styles: Record<string, string>): Parameters<typeof readBoxSides>[0] {
  const pick = (prop: string) => styles[prop] ?? ''
  return {
    marginTop: pick('marginTop'),
    marginRight: pick('marginRight'),
    marginBottom: pick('marginBottom'),
    marginLeft: pick('marginLeft'),
    paddingTop: pick('paddingTop'),
    paddingRight: pick('paddingRight'),
    paddingBottom: pick('paddingBottom'),
    paddingLeft: pick('paddingLeft'),
    borderTopWidth: pick('borderTopWidth'),
    borderRightWidth: pick('borderRightWidth'),
    borderBottomWidth: pick('borderBottomWidth'),
    borderLeftWidth: pick('borderLeftWidth'),
  }
}

function boxModelFromStyles(rect: OverlayRect, styles: Record<string, string>): BoxModel {
  try {
    return boxModelFromRect(rect, readBoxSides(readSides(styles)))
  } catch {
    return boxModelFromRect(rect, ZERO_BOX_SIDES)
  }
}

function gridLinesFromStyles(rect: OverlayRect, styles: Record<string, string>): GridLines | null {
  if (styles.display !== 'grid' && styles.display !== 'inline-grid') return null
  const lines = gridOverlayLines(
    rect,
    styles.gridTemplateColumns ?? '',
    styles.gridTemplateRows ?? '',
    parseGap(styles.columnGap ?? '0'),
    parseGap(styles.rowGap ?? '0'),
  )
  if (lines.vertical.length === 0 && lines.horizontal.length === 0) return null
  return lines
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
 * Keeps the rectangles the canvas overlays draw, measured from the sandboxed
 * document through useMeasureClient. Each pass re-runs when its inputs change
 * (document reload, selection, hover, drop preview, zoom), because a reload
 * replaces the document the rectangles came from.
 */
export function useCanvasMeasurement({
  page,
  selectedId,
  preview,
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
  const { frameEl, withMeasure, postToFrame, iframeRef } = useMeasureClient(dragging)

  const [selectedStyles, setSelectedStyles] = useState<Record<string, string>>({})
  const [frameHeight, setFrameHeight] = useState(720)
  const [overlay, setOverlay] = useState<OverlayRect | null>(null)
  const [boxModel, setBoxModel] = useState<BoxModel | null>(null)
  const [parentOverlay, setParentOverlay] = useState<{
    rect: OverlayRect
    name: string
  } | null>(null)
  const [hoverRect, setHoverRect] = useState<OverlayRect | null>(null)
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [emptyRects, setEmptyRects] = useState<OverlayRect[]>([])
  const [gridLines, setGridLines] = useState<GridLines | null>(null)
  const [dropBox, setDropBox] = useState<IndicatorBox | null>(null)
  const [altDown, setAltDown] = useState(false)
  const activeHoverId = preview || dragging ? null : hoveredId

  const syncHeight = useCallback(() => {
    withMeasure((client) => {
      void client.requestDoc().then((doc) => {
        if (!doc) return
        setFrameHeight(Math.max(doc.scrollHeight, doc.bodyScrollHeight, 480))
      })
    })
  }, [withMeasure])

  const syncSelection = useCallback(() => {
    if (!selectedId || preview) {
      setOverlay(null)
      setBoxModel(null)
      setParentOverlay(null)
      setGridLines(null)
      setSelectedStyles({})
      return
    }
    withMeasure((client) => {
      void client.request(selectedId, MEASURE_STYLE_PROPS).then((measured: MeasuredNode | null) => {
        if (!measured) {
          setOverlay(null)
          setBoxModel(null)
          setGridLines(null)
          setSelectedStyles({})
          return
        }
        setOverlay(measured.rect)
        setBoxModel(boxModelFromStyles(measured.rect, measured.styles))
        setGridLines(gridLinesFromStyles(measured.rect, measured.styles))
        setSelectedStyles(measured.styles)
        const parent = page ? findParent(page.root, selectedId) : null
        if (!parent || parent.id === selectedId) {
          setParentOverlay(null)
          return
        }
        void client.request(parent.id).then((parentMeasured) => {
          setParentOverlay(parentMeasured ? { rect: parentMeasured.rect, name: parent.name } : null)
        })
      })
    })
  }, [selectedId, preview, page, withMeasure])

  const syncHover = useCallback(() => {
    if (!activeHoverId || activeHoverId === selectedId) {
      setHoverRect(null)
      return
    }
    withMeasure((client) => {
      void client.request(activeHoverId).then((measured) => {
        setHoverRect(measured ? measured.rect : null)
      })
    })
  }, [activeHoverId, selectedId, withMeasure])

  const syncEmpty = useCallback(() => {
    if (!page || preview) {
      setEmptyRects([])
      return
    }
    const ids = collectEmptyContainerIds(page.root).filter((id) => id !== selectedId)
    withMeasure((client) => {
      void Promise.all(ids.map((id) => client.request(id))).then((measured) => {
        const rects = measured
          .map((item) => item?.rect ?? null)
          .filter((rect): rect is OverlayRect => rect !== null)
        setEmptyRects(rects)
      })
    })
  }, [page, preview, selectedId, withMeasure])

  const syncDrop = useCallback(() => {
    if (!dropPreview || preview) {
      setDropBox(null)
      return
    }
    withMeasure((client) => {
      void client.request(dropPreview.targetId).then((measured) => {
        if (!measured) {
          setDropBox(null)
          return
        }
        setDropBox(
          indicatorBox(
            measured.rect,
            dropPreview.placement,
            dropPreview.axis ?? 'vertical',
            dropPreview.rtl ?? true,
          ),
        )
      })
    })
  }, [dropPreview, preview, withMeasure])

  // the document reloaded: every rectangle is stale, so measure everything again
  useEffect(() => {
    const iframe = frameEl
    if (!iframe) return
    const syncAll = () => {
      syncHeight()
      syncSelection()
      syncHover()
      syncEmpty()
      syncDrop()
    }
    const onLoad = () => {
      syncAll()
      requestAnimationFrame(syncAll)
    }
    iframe.addEventListener('load', onLoad)
    onLoad()
    return () => iframe.removeEventListener('load', onLoad)
    // frameEl is the same element for the life of the document; srcDoc is what
    // actually changes it, so it is the reload signal
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [srcDoc, syncHeight, syncSelection, syncHover, syncEmpty, syncDrop])

  // zoom and device change the frame's box, so re-measure on the next tick
  useEffect(() => {
    void Promise.resolve().then(() => syncSelection())
  }, [syncSelection, zoom, device])

  useEffect(() => {
    void Promise.resolve().then(() => syncHover())
  }, [syncHover, zoom, device])

  useEffect(() => {
    void Promise.resolve().then(() => syncEmpty())
  }, [syncEmpty, zoom, device])

  useEffect(() => {
    void Promise.resolve().then(() => syncDrop())
  }, [syncDrop, zoom, device])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => setAltDown(event.altKey)
    const onBlur = () => setAltDown(false)
    window.addEventListener('keydown', onKey)
    window.addEventListener('keyup', onKey)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('keyup', onKey)
      window.removeEventListener('blur', onBlur)
    }
  }, [])

  // the measure client settles its own replies first, so it is checked before
  // the document events are interpreted
  useCanvasMessages({
    iframeRef,
    preview,
    zoom,
    pageRootId: page?.root.id,
    onSelect,
    onHover: setHoveredId,
    onNavigate,
    onContextMenu,
    onModifier: setAltDown,
  })

  // the measure client settles its own replies first: a message that answers a
  // pending request must not also be treated as a canvas event
  useEffect(() => {
    const onReply = (event: MessageEvent<CanvasMessage>) => {
      if (event.source !== iframeRef.current?.contentWindow) return
      withMeasure((client) => client.handleMessage(event))
    }
    window.addEventListener('message', onReply)
    return () => window.removeEventListener('message', onReply)
  }, [iframeRef, withMeasure])

  return {
    frameEl,
    postToFrame,
    selectedStyles,
    frameHeight,
    overlay,
    boxModel,
    parentOverlay,
    hoverRect,
    hoveredId,
    emptyRects,
    gridLines,
    dropBox,
    altDown,
    dragging,
    iframeRef,
  }
}
