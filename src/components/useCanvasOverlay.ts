import { useCallback } from 'react'
import { canvasOverlayFlags } from '../editor/canvasMetrics.ts'
import { buildClearPreviewRequest, buildPreviewStyleRequest } from '../editor/measureBridge.ts'
import type { NodeStyle, Page } from '../editor/types.ts'

/** Everything the overlay layer needs beyond the measured rectangles: the
 *  visibility flags, the guide preview and commit plumbing, and the canvas
 *  background context menu. Kept in one hook so Canvas stays the frame. */
export function useCanvasOverlay({
  preview,
  dropBox,
  gridOverlay,
  altDown,
  hoverRect,
  selectedId,
  hoveredId,
  overlay,
  selectedNode,
  postToFrame,
  updateNodeById,
  page,
  openMenu,
}: {
  preview: boolean
  dropBox: unknown
  gridOverlay: boolean
  altDown: boolean
  hoverRect: { top: number; left: number; width: number; height: number } | null
  selectedId: string | null
  hoveredId: string | null
  overlay: { top: number; left: number; width: number; height: number } | null
  selectedNode: { id: string } | null
  postToFrame: (message: unknown) => void
  updateNodeById: (id: string, patch: { style: NodeStyle }) => void
  page: Page | null | undefined
  openMenu: (id: string | null, x: number, y: number) => void
}) {
  const { showGuides, showGridLines, measures } = canvasOverlayFlags({
    preview,
    dropBox,
    gridOverlay,
    altDown,
    hoverRect,
    selectedId,
    hoveredId,
    overlay,
  })

  const onPreview = useCallback(
    (style: Record<string, string>) => {
      if (!selectedNode) return
      postToFrame(buildPreviewStyleRequest(selectedNode.id, style))
    },
    [selectedNode, postToFrame],
  )

  const onPreviewClear = useCallback(() => {
    if (!selectedNode) return
    postToFrame(buildClearPreviewRequest(selectedNode.id))
  }, [selectedNode, postToFrame])

  const onCommit = useCallback(
    (style: NodeStyle) => {
      if (!selectedNode) return
      updateNodeById(selectedNode.id, { style })
    },
    [selectedNode, updateNodeById],
  )

  const onCanvasContextMenu = useCallback(
    (event: {
      target: unknown
      currentTarget: unknown
      clientX: number
      clientY: number
      preventDefault: () => void
    }) => {
      if (event.target !== event.currentTarget || !page || preview) return
      event.preventDefault()
      openMenu(page.root.id, event.clientX, event.clientY)
    },
    [page, preview, openMenu],
  )

  return {
    showGuides,
    showGridLines,
    measures,
    onPreview,
    onPreviewClear,
    onCommit,
    onCanvasContextMenu,
  }
}
