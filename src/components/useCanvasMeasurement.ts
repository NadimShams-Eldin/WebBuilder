import { useCallback, useEffect, useRef, useState } from 'react'
import { useDndContext } from '@dnd-kit/core'
import { boxModelFromRect, readBoxSides, type BoxModel } from '../editor/boxModel.ts'
import { collectEmptyContainerIds, gridOverlayLines } from '../editor/canvasGuides.ts'
import { registerCanvasIframe } from '../editor/dnd.ts'
import { indicatorBox, type IndicatorBox } from '../editor/drop.ts'
import {
  buildClearPreviewRequest,
  buildPreviewStyleRequest,
  createMeasureClient,
  type MeasuredNode,
} from '../editor/measureBridge.ts'
import { findParent } from '../editor/tree.ts'
import type { DropIntent } from '../editor/tree.ts'
import type { Node } from '../editor/types.ts'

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

type MeasureClient = ReturnType<typeof createMeasureClient>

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

/** What the canvas asks the app to do when the document sends an event. */
export type CanvasActions = {
  onSelect: (id: string | null) => void
  onHover: (id: string | null) => void
  onNavigate: (pageId: string) => void
  onContextMenu: (id: string | null, x: number, y: number) => void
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
 * Everything the canvas learns from the document inside the iframe.
 *
 * The iframe is sandboxed without allow-same-origin, so every rectangle comes
 * from the postMessage bridge in measureBridge.ts: this hook owns the client,
 * keeps the measured rectangles, and re-measures when the document, the
 * selection, the hover, the drop preview or the zoom change.
 */
export function useCanvasMeasurement({
  page,
  selectedId,
  preview,
  zoom,
  device,
  dropPreview,
  srcDoc,
  actions,
}: {
  page: { root: Node } | null | undefined
  selectedId: string | null
  preview: boolean
  zoom: number
  device: 'desktop' | 'tablet' | 'phone'
  dropPreview: DropIntent | null
  srcDoc: string
  actions: CanvasActions
}): CanvasMeasurement {
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const [selectedStyles, setSelectedStyles] = useState<Record<string, string>>({})
  const measureRef = useRef<MeasureClient | null>(null)
  const [frameEl, setFrameEl] = useState<HTMLIFrameElement | null>(null)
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
  const { active } = useDndContext()
  const dragging = Boolean(active)
  const activeHoverId = preview || dragging ? null : hoveredId

  const withMeasure = useCallback((run: (client: MeasureClient) => void) => {
    const client = measureRef.current
    if (client) run(client)
  }, [])

  const postToFrame = useCallback(
    (message: unknown) => {
      frameEl?.contentWindow?.postMessage(message, '*')
    },
    [frameEl],
  )

  const syncHeight = useCallback(() => {
    withMeasure((client) => {
      void client.requestDoc().then((doc) => {
        if (!doc) return
        setFrameHeight(Math.max(doc.scrollHeight, doc.bodyScrollHeight, 480))
      })
    })
  }, [withMeasure])

  const syncOverlay = useCallback(() => {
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

  // the measure client lives as long as the iframe does
  useEffect(() => {
    const frame = iframeRef.current
    setFrameEl(frame)
    registerCanvasIframe(frame)
    measureRef.current = createMeasureClient((message) => {
      iframeRef.current?.contentWindow?.postMessage(message, '*')
    })
    return () => {
      registerCanvasIframe(null)
      measureRef.current = null
    }
  }, [iframeRef])

  useEffect(() => {
    const iframe = iframeRef.current
    if (!iframe) return

    const syncAll = () => {
      syncHeight()
      syncOverlay()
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
  }, [srcDoc, syncHeight, syncOverlay, syncHover, syncEmpty, syncDrop])

  useEffect(() => {
    void Promise.resolve().then(() => syncOverlay())
  }, [syncOverlay, zoom, device])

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

  useEffect(() => {
    const onMessage = (event: MessageEvent<CanvasMessage>) => {
      if (event.source !== iframeRef.current?.contentWindow) return
      let handled = false
      withMeasure((client) => {
        handled = client.handleMessage(event)
      })
      if (handled) return
      if (event.data?.source !== 'qitma-canvas') return
      if (event.data.type === 'navigate' && event.data.pageId) {
        actions.onNavigate(event.data.pageId)
        return
      }
      if (preview) return
      if (event.data.type === 'modifier') {
        setAltDown(Boolean(event.data.alt))
        return
      }
      if (event.data.type === 'contextmenu') {
        const frame = iframeRef.current
        if (!frame) return
        const bounds = frame.getBoundingClientRect()
        actions.onContextMenu(
          event.data.id ?? page?.root.id ?? null,
          bounds.left + (event.data.x ?? 0) * zoom,
          bounds.top + (event.data.y ?? 0) * zoom,
        )
        return
      }
      if (event.data.type === 'hover') {
        setHoveredId(event.data.id ?? null)
        return
      }
      if (event.data.type !== 'select') return
      actions.onSelect(event.data.id ?? null)
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [preview, withMeasure, actions, zoom, page?.root.id])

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

/** Preview messages the guides use when dragging a track or a gap. */
export const canvasPreviewMessages = { buildPreviewStyleRequest, buildClearPreviewRequest }
