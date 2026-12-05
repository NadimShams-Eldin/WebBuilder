import { useI18n } from '../editor/useI18n.ts'
import { CanvasOverlayLayer } from './CanvasOverlay.tsx'
import { ContextMenu } from './ContextMenu'
import { useCanvasModel } from './useCanvasModel.ts'
import { useNodeContextMenu } from './useNodeContextMenu'

/** The canvas: the iframe, the overlays drawn from measurements, and the
 *  gestures that reach into the document. The store slice, the debounced
 *  document, the measurement pass and the overlay wiring live in
 *  useCanvasModel; this file keeps the frame markup. */
export function Canvas() {
  const { t } = useI18n()
  const { menu, openMenu, closeMenu } = useNodeContextMenu()
  const {
    project,
    projectTrusted,
    preview,
    page,
    device,
    zoom,
    width,
    srcDoc,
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
    showGuides,
    showGridLines,
    measures,
    onPreview,
    onPreviewClear,
    onCommit,
    onCanvasContextMenu,
  } = useCanvasModel(openMenu)

  return (
    <div
      className="relative shadow-sm"
      style={{ width: width * zoom, height: frameHeight * zoom }}
      onContextMenu={onCanvasContextMenu}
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
            onPreview={onPreview}
            onPreviewClear={onPreviewClear}
            onCommit={onCommit}
          />
        )}
      </div>
      {menu ? <ContextMenu menu={menu} onClose={closeMenu} /> : null}
    </div>
  )
}
