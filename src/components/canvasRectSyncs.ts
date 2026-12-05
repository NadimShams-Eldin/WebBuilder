import type { BoxModel } from '../editor/boxModel.ts'
import { collectEmptyContainerIds } from '../editor/canvasGuides.ts'
import { boxModelFrom, gridLinesFrom, MEASURE_STYLE_PROPS } from '../editor/canvasMetrics.ts'
import type { GridLines, OverlayRect } from '../editor/canvasMetrics.ts'
import { indicatorBox, type IndicatorBox } from '../editor/drop.ts'
import type { MeasuredNode } from '../editor/measureBridge.ts'
import { findParent, type DropIntent } from '../editor/tree.ts'
import type { Node } from '../editor/types.ts'

/** The measurement client the bridge hook hands out. */
export type MeasureClientApi = {
  request: (
    nodeId: string,
    styleProps?: string[],
  ) => Promise<{ rect: OverlayRect; styles: Record<string, string> } | null>
  requestDoc: () => Promise<{ scrollHeight: number; bodyScrollHeight: number } | null>
}

export type WithMeasure = (run: (client: MeasureClientApi) => void) => void

/** Every rectangle state the overlay layer draws, as plain setters. */
export type RectSetters = {
  setFrameHeight: (value: number) => void
  setOverlay: (value: OverlayRect | null) => void
  setBoxModel: (value: BoxModel | null) => void
  setParentOverlay: (value: { rect: OverlayRect; name: string } | null) => void
  setHoverRect: (value: OverlayRect | null) => void
  setEmptyRects: (value: OverlayRect[]) => void
  setGridLines: (value: GridLines | null) => void
  setSelectedStyles: (value: Record<string, string>) => void
  setDropBox: (value: IndicatorBox | null) => void
}

/** The frame's scroll height drives the canvas viewport height. */
export function syncHeightPass(setters: RectSetters, withMeasure: WithMeasure): void {
  withMeasure((client) => {
    void client.requestDoc().then((doc) => {
      if (!doc) return
      setters.setFrameHeight(Math.max(doc.scrollHeight, doc.bodyScrollHeight, 480))
    })
  })
}

/** The selection's overlay, box model, grid lines and parent outline. */
export function syncSelectionPass(
  setters: RectSetters,
  withMeasure: WithMeasure,
  {
    page,
    selectedId,
    preview,
  }: { page: { root: Node } | null | undefined; selectedId: string | null; preview: boolean },
): void {
  if (!selectedId || preview) {
    setters.setOverlay(null)
    setters.setBoxModel(null)
    setters.setParentOverlay(null)
    setters.setGridLines(null)
    setters.setSelectedStyles({})
    return
  }
  withMeasure((client) => {
    void client.request(selectedId, MEASURE_STYLE_PROPS).then((measured: MeasuredNode | null) => {
      if (!measured) {
        setters.setOverlay(null)
        setters.setBoxModel(null)
        setters.setGridLines(null)
        setters.setSelectedStyles({})
        return
      }
      setters.setOverlay(measured.rect)
      setters.setBoxModel(boxModelFrom(measured.rect, measured.styles))
      setters.setGridLines(gridLinesFrom(measured.rect, measured.styles))
      setters.setSelectedStyles(measured.styles)
      const parent = page ? findParent(page.root, selectedId) : null
      if (!parent || parent.id === selectedId) {
        setters.setParentOverlay(null)
        return
      }
      void client.request(parent.id).then((parentMeasured) => {
        setters.setParentOverlay(
          parentMeasured ? { rect: parentMeasured.rect, name: parent.name } : null,
        )
      })
    })
  })
}

/** The hover outline; the caller passes a null id while dragging or in the
 *  preview, and the selected node never gets one. */
export function syncHoverPass(
  setters: RectSetters,
  withMeasure: WithMeasure,
  { activeHoverId, selectedId }: { activeHoverId: string | null; selectedId: string | null },
): void {
  if (!activeHoverId || activeHoverId === selectedId) {
    setters.setHoverRect(null)
    return
  }
  withMeasure((client) => {
    void client.request(activeHoverId).then((measured) => {
      setters.setHoverRect(measured ? measured.rect : null)
    })
  })
}

/** Dashed hints for containers with no children yet, minus the selection. */
export function syncEmptyPass(
  setters: RectSetters,
  withMeasure: WithMeasure,
  {
    page,
    preview,
    selectedId,
  }: { page: { root: Node } | null | undefined; preview: boolean; selectedId: string | null },
): void {
  if (!page || preview) {
    setters.setEmptyRects([])
    return
  }
  const ids = collectEmptyContainerIds(page.root).filter((id) => id !== selectedId)
  withMeasure((client) => {
    void Promise.all(ids.map((id) => client.request(id))).then((measured) => {
      const rects = measured
        .map((item) => item?.rect ?? null)
        .filter((rect): rect is OverlayRect => rect !== null)
      setters.setEmptyRects(rects)
    })
  })
}

/** The drop indicator box while dragging a block or layer. */
export function syncDropPass(
  setters: RectSetters,
  withMeasure: WithMeasure,
  { dropPreview, preview }: { dropPreview: DropIntent | null; preview: boolean },
): void {
  if (!dropPreview || preview) {
    setters.setDropBox(null)
    return
  }
  withMeasure((client) => {
    void client.request(dropPreview.targetId).then((measured) => {
      if (!measured) {
        setters.setDropBox(null)
        return
      }
      setters.setDropBox(
        indicatorBox(
          measured.rect,
          dropPreview.placement,
          dropPreview.axis ?? 'vertical',
          dropPreview.rtl ?? true,
        ),
      )
    })
  })
}

/** The five measurement passes, as the effects that re-run them see them. */
export type RectSyncs = {
  syncAll: () => void
  syncSelection: () => void
  syncHover: () => void
  syncEmpty: () => void
  syncDrop: () => void
}
