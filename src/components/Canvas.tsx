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
      className={preview ? 'relative flex h-full flex-col overflow-hidden' : 'relative shadow-sm'}
      style={preview ? { width } : { width: width * zoom, height: frameHeight * zoom }}
      onContextMenu={onCanvasContextMenu}
    >
      {/* The editor frame keeps its measured size in both modes. In preview it
          stays mounted but hidden so returning is instant; the preview frame
          mounts only for preview and uses the selected device width. */}
      <div
        className="absolute top-0 left-0 origin-top-left"
        style={{ width, height: frameHeight, transform: `scale(${zoom})` }}
      >
        <iframe
          ref={iframeRef}
          title={t('header.preview')}
          srcDoc={srcDoc}
          sandbox="allow-scripts"
          className="absolute inset-0 block h-full w-full border-0 bg-white dark:bg-neutral-900"
          data-device={device}
          data-width={width}
          data-kind="editor"
          aria-hidden={preview || undefined}
          tabIndex={preview ? -1 : undefined}
          style={{
            pointerEvents: preview || dragging ? 'none' : 'auto',
            visibility: preview ? 'hidden' : 'visible',
          }}
        />
        {!preview && !projectTrusted ? (
          <p
            role="status"
            className="absolute inset-x-0 bottom-0 bg-amber-100 px-2 py-1 text-center text-[11px] text-amber-900"
          >
            {t('canvas.untrustedNotice')}
          </p>
        ) : null}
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
      {preview ? (
        <div className="relative min-h-0 flex-1">
          <iframe
            ref={previewRef}
            title={t('header.preview')}
            srcDoc={previewSrcDoc}
            sandbox="allow-scripts"
            className="absolute inset-0 block h-full w-full border-0 bg-white dark:bg-neutral-900"
            data-device={device}
            data-width={width}
            data-kind="preview"
          />
        </div>
      ) : null}
      {preview && !projectTrusted ? (
        <p
          role="status"
          className="shrink-0 bg-amber-100 px-2 py-1 text-center text-[11px] text-amber-900"
        >
          {t('canvas.untrustedNotice')}
        </p>
      ) : null}
      {menu ? <ContextMenu menu={menu} onClose={closeMenu} /> : null}
    </div>
  )
}
