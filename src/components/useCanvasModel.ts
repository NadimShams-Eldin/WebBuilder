import { useRef } from 'react'
import { deviceWidths, getActivePage, useEditorStore } from '../editor/store.ts'
import { useDesignStore } from '../editor/designStore.ts'
import { findNode } from '../editor/tree.ts'
import { useCanvasOverlay } from './useCanvasOverlay.ts'
import { useCanvasSrcDocs } from './useCanvasDocument.ts'
import { useCanvasMeasurement } from './useCanvasMeasurement.ts'
import { useTimelineScrub } from './useTimelineScrub'

/** Everything the canvas frame renders from: the store slice, the debounced
 *  document, one measurement pass and the overlay wiring. Canvas itself keeps
 *  only the markup and the context menu. */
export function useCanvasModel(openMenu: (id: string | null, x: number, y: number) => void) {
  const project = useEditorStore((s) => s.project)
  const projectTrusted = useEditorStore((s) => s.projectTrusted)
  const activePageId = useEditorStore((s) => s.activePageId)
  const device = useEditorStore((s) => s.device)
  const zoom = useEditorStore((s) => s.zoom)
  const selectedId = useEditorStore((s) => s.selectedId)
  const dropPreview = useEditorStore((s) => s.dropPreview)
  const setSelectedId = useEditorStore((s) => s.setSelectedId)
  const setActivePage = useEditorStore((s) => s.setActivePage)
  const setRightTab = useEditorStore((s) => s.setRightTab)
  const updateNodeById = useEditorStore((s) => s.updateNodeById)
  const workspace = useEditorStore((s) => s.workspace)
  const gridOverlay = useEditorStore((s) => s.gridOverlay)
  const design = useDesignStore((s) => s.design)

  const page = getActivePage(project, activePageId)
  const selectedNode = page && selectedId ? findNode(page.root, selectedId) : null
  const preview = workspace === 'preview'
  const previewRef = useRef<HTMLIFrameElement>(null)
  // Both documents come from one debounced snapshot. The editor frame stays
  // mounted (hidden) through preview mode, while the preview frame mounts only
  // while preview is active so it always shows a fresh runtime state.
  const documents = useCanvasSrcDocs(project, activePageId)
  const srcDoc = documents.editor
  const previewSrcDoc = documents.preview
  const width = deviceWidths(design)[device]

  const {
    frameEl,
    iframeRef,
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
  } = useCanvasMeasurement({
    page,
    selectedId,
    preview,
    previewRef,
    zoom,
    device,
    dropPreview,
    srcDoc,
    // selecting in the canvas also reveals the outline, so the selection is
    // visible in the tree as well as on the page
    onSelect: (id: string | null) => {
      setSelectedId(id)
      if (id) setRightTab('outline')
    },
    onHover: () => {},
    onNavigate: (pageId: string) => setActivePage(pageId),
    onContextMenu: (id: string | null, x: number, y: number) => openMenu(id, x, y),
  })
  useTimelineScrub(preview ? null : frameEl)

  const overlaySignals = useCanvasOverlay({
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
  })

  return {
    project,
    projectTrusted,
    preview,
    previewRef,
    page,
    device,
    zoom,
    width,
    srcDoc,
    previewSrcDoc,
    frameHeight,
    iframeRef,
    dragging,
    selectedNode,
    overlay,
    boxModel,
    parentOverlay,
    selectedStyles,
    gridLines,
    emptyRects,
    hoverRect,
    dropBox,
    ...overlaySignals,
  }
}
