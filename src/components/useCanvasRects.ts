import { useCallback, useMemo, useState } from 'react'
import type { BoxModel } from '../editor/boxModel.ts'
import type { GridLines, OverlayRect } from '../editor/canvasMetrics.ts'
import type { IndicatorBox } from '../editor/drop.ts'
import type { DropIntent } from '../editor/tree.ts'
import type { Node } from '../editor/types.ts'
import {
  syncDropPass,
  syncEmptyPass,
  syncHeightPass,
  syncHoverPass,
  syncSelectionPass,
  type RectSetters,
  type WithMeasure,
} from './canvasRectSyncs'
import { useRectSyncEffects } from './useRectSyncEffects'

export type CanvasRects = {
  frameHeight: number
  overlay: OverlayRect | null
  boxModel: BoxModel | null
  parentOverlay: { rect: OverlayRect; name: string } | null
  hoverRect: OverlayRect | null
  hoveredId: string | null
  setHoveredId: (id: string | null) => void
  setAltDown: (alt: boolean) => void
  emptyRects: OverlayRect[]
  gridLines: GridLines | null
  dropBox: IndicatorBox | null
  altDown: boolean
  selectedStyles: Record<string, string>
}

/**
 * The rectangles the canvas overlays draw, measured from the sandboxed document.
 *
 * There is one pass per overlay, and each re-runs when its inputs change: the
 * selection, the hover, the drop preview, or the document itself (a reload
 * replaces the document the rectangles came from, and zoom/device change the
 * frame's box). Hovering is ignored while dragging or in the preview. The pass
 * bodies live in canvasRectSyncs.ts and the effects in useRectSyncEffects.ts;
 * this hook owns the state and the pass identities.
 */
export function useCanvasRects({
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
}: {
  frameEl: HTMLIFrameElement | null
  withMeasure: WithMeasure
  page: { root: Node } | null | undefined
  selectedId: string | null
  preview: boolean
  dragging: boolean
  dropPreview: DropIntent | null
  srcDoc: string
  zoom: number
  device: 'desktop' | 'tablet' | 'phone'
}): CanvasRects {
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

  // React guarantees these setter identities, so one memo keeps the pass
  // dependencies stable without listing nine setters per callback.
  const setters = useMemo<RectSetters>(
    () => ({
      setFrameHeight,
      setOverlay,
      setBoxModel,
      setParentOverlay,
      setHoverRect,
      setEmptyRects,
      setGridLines,
      setSelectedStyles,
      setDropBox,
    }),
    [],
  )

  const syncHeight = useCallback(() => syncHeightPass(setters, withMeasure), [setters, withMeasure])

  const syncSelection = useCallback(
    () => syncSelectionPass(setters, withMeasure, { page, selectedId, preview }),
    [setters, withMeasure, page, selectedId, preview],
  )

  const syncHover = useCallback(
    () => syncHoverPass(setters, withMeasure, { activeHoverId, selectedId }),
    [setters, withMeasure, activeHoverId, selectedId],
  )

  const syncEmpty = useCallback(
    () => syncEmptyPass(setters, withMeasure, { page, preview, selectedId }),
    [setters, withMeasure, page, preview, selectedId],
  )

  const syncDrop = useCallback(
    () => syncDropPass(setters, withMeasure, { dropPreview, preview }),
    [setters, withMeasure, dropPreview, preview],
  )

  const syncAll = useCallback(() => {
    syncHeight()
    syncSelection()
    syncHover()
    syncEmpty()
    syncDrop()
  }, [syncHeight, syncSelection, syncHover, syncEmpty, syncDrop])

  useRectSyncEffects({
    frameEl,
    srcDoc,
    zoom,
    device,
    setAltDown,
    syncAll,
    syncSelection,
    syncHover,
    syncEmpty,
    syncDrop,
  })

  return {
    frameHeight,
    overlay,
    boxModel,
    parentOverlay,
    hoverRect,
    hoveredId,
    setHoveredId,
    setAltDown,
    emptyRects,
    gridLines,
    dropBox,
    altDown,
    selectedStyles,
  }
}
