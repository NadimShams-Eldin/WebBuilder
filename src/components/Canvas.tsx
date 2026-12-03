import { useMemo } from 'react'
import { measureSegments } from '../editor/canvasGuides.ts'
import { buildClearPreviewRequest, buildPreviewStyleRequest } from '../editor/measureBridge.ts'
import { renderPageHtml } from '../editor/render.ts'
import { DEVICE_WIDTHS, getActivePage, useEditorStore } from '../editor/store.ts'
import { findNode } from '../editor/tree.ts'
import { useI18n } from '../editor/useI18n.ts'
import { CanvasOverlayLayer } from './CanvasOverlay.tsx'
import { ContextMenu } from './ContextMenu'
import { useCanvasDocument } from './useCanvasDocument.ts'
import { useCanvasMeasurement } from './useCanvasMeasurement.ts'
import { useNodeContextMenu } from './useNodeContextMenu'
import { useTimelineScrub } from './useTimelineScrub'

/** The canvas: the iframe, the overlays drawn from measurements, and the
 *  gestures that reach into the document. */
export function Canvas() {
  const { t } = useI18n()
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
  const { menu, openMenu, closeMenu } = useNodeContextMenu()
  const workspace = useEditorStore((s) => s.workspace)
  const gridOverlay = useEditorStore((s) => s.gridOverlay)
  const preview = workspace === 'preview'

  const page = getActivePage(project, activePageId)
  const selectedNode = page && selectedId ? findNode(page.root, selectedId) : null
  // The iframe reloads whenever srcdoc changes, so the document is built from a
  // debounced copy of the project: typing stays responsive and the canvas
  // catches up once the typing burst stops.
  const docProject = useCanvasDocument(project)
  const docPage = getActivePage(docProject, activePageId)
  const srcDoc = useMemo(
    () =>
      docPage
        ? renderPageHtml(docProject, docPage.root, preview ? 'preview' : 'editor', docPage)
        : '',
    [docProject, docPage, preview],
  )
  const width = DEVICE_WIDTHS[device]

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

  const showGuides = !preview && !dropBox
  const showGridLines = showGuides && gridOverlay
  const measureTarget =
    showGridLines && altDown && hoverRect && selectedId && hoveredId !== selectedId
      ? hoverRect
      : null
  const measures = overlay && measureTarget ? measureSegments(overlay, measureTarget) : []
  const previewStyle = (style: Record<string, string>) => {
    if (!selectedNode) return
    postToFrame(buildPreviewStyleRequest(selectedNode.id, style))
  }
  const clearPreview = () => {
    if (!selectedNode) return
    postToFrame(buildClearPreviewRequest(selectedNode.id))
  }

  return (
    <div
      className="relative shadow-sm"
      style={{ width: width * zoom, height: frameHeight * zoom }}
      onContextMenu={(event) => {
        if (event.target !== event.currentTarget || !page || preview) return
        event.preventDefault()
        openMenu(page.root.id, event.clientX, event.clientY)
      }}
    >
      <div
        className="absolute top-0 left-0 origin-top-left"
        style={{ width, height: frameHeight, transform: `scale(${zoom})` }}
      >
        <iframe
          ref={iframeRef}
          title={t('header.preview')}
          srcDoc={srcDoc}
          sandbox="allow-scripts"
          className="block h-full w-full border-0 bg-white dark:bg-neutral-900"
          data-device={device}
          data-width={width}
          style={{ pointerEvents: dragging ? 'none' : 'auto' }}
        />
        {projectTrusted ? null : (
          <p className="absolute inset-x-0 bottom-0 bg-amber-100 px-2 py-1 text-center text-[11px] text-amber-900">
            {t('canvas.untrustedNotice')}
          </p>
        )}
        {preview ? null : (
          <CanvasOverlayLayer
            showGuides={showGuides}
            showGridLines={showGridLines}
            rtl={project.theme.direction !== 'ltr'}
            overlay={overlay}
            boxModel={boxModel}
            selectedNode={selectedNode}
            selectedStyles={selectedStyles}
            gridLines={gridLines}
            parentOverlay={parentOverlay}
            emptyRects={emptyRects}
            hoverRect={hoverRect}
            measures={measures}
            measureTarget={hoverRect}
            dropBox={dropBox}
            width={width}
            zoom={zoom}
            rootId={page?.root.id ?? null}
            onPreview={previewStyle}
            onPreviewClear={clearPreview}
            onCommit={(style) => {
              if (!selectedNode) return
              updateNodeById(selectedNode.id, { style })
            }}
          />
        )}
      </div>
      {menu ? <ContextMenu menu={menu} onClose={closeMenu} /> : null}
    </div>
  )
}
