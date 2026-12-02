import { useDndContext } from '@dnd-kit/core'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { boxModelFromRect, formatBoxSize, readBoxSides, type BoxModel } from '../editor/boxModel.ts'
import {
  collectEmptyContainerIds,
  gridOverlayLines,
  measureSegments,
} from '../editor/canvasGuides.ts'
import { registerCanvasIframe } from '../editor/dnd.ts'
import { indicatorBox, type IndicatorBox } from '../editor/drop.ts'
import {
  buildClearPreviewRequest,
  buildPreviewStyleRequest,
  createMeasureClient,
  type MeasuredNode,
} from '../editor/measureBridge.ts'
import { renderPageHtml } from '../editor/render.ts'
import { DEVICE_WIDTHS, getActivePage, useEditorStore } from '../editor/store.ts'
import { findNode, findParent } from '../editor/tree.ts'
import { useI18n } from '../editor/useI18n.ts'
import { BoxModelOverlay, ParentOutline } from './BoxModelOverlay'
import { CanvasGuides } from './CanvasGuides'
import { ContextMenu } from './ContextMenu'
import { SelectionToolbar } from './SelectionToolbar'
import { useNodeContextMenu } from './useNodeContextMenu'
import { useTimelineScrub } from './useTimelineScrub'

type OverlayRect = { top: number; left: number; width: number; height: number }

type GridLines = { vertical: number[]; horizontal: number[] }

type CanvasMessage = {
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
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const [selectedStyles, setSelectedStyles] = useState<Record<string, string>>({})
  const measureRef = useRef<MeasureClient | null>(null)
  const withMeasure = useCallback((run: (client: MeasureClient) => void) => {
    const client = measureRef.current
    if (client) run(client)
  }, [])
  const { active } = useDndContext()
  const dragging = Boolean(active)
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
  const [frameEl, setFrameEl] = useState<HTMLIFrameElement | null>(null)
  useTimelineScrub(preview ? null : frameEl)
  const postToFrame = useCallback(
    (message: unknown) => {
      frameEl?.contentWindow?.postMessage(message, '*')
    },
    [frameEl],
  )

  const page = getActivePage(project, activePageId)
  const selectedNode = page && selectedId ? findNode(page.root, selectedId) : null
  const srcDoc = useMemo(
    () => (page ? renderPageHtml(project, page.root, preview ? 'preview' : 'editor', page) : ''),
    [project, page, preview],
  )
  const rtl = project.theme.direction !== 'ltr'

  const width = DEVICE_WIDTHS[device]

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

  const activeHoverId = preview || dragging ? null : hoveredId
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
  }, [])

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
        setActivePage(event.data.pageId)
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
        openMenu(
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
      setSelectedId(event.data.id ?? null)
      if (event.data.id) setRightTab('outline')
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [
    preview,
    withMeasure,
    setSelectedId,
    setRightTab,
    setActivePage,
    openMenu,
    zoom,
    page?.root.id,
  ])

  const showGuides = !preview && !dropBox
  const showGridLines = showGuides && gridOverlay
  const measureTarget =
    showGridLines && altDown && hoverRect && selectedId && hoveredId !== selectedId
      ? hoverRect
      : null
  const measures = overlay && measureTarget ? measureSegments(overlay, measureTarget) : []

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
          <div
            className="pointer-events-none absolute inset-0 z-[5]"
            data-overlay="selection"
            aria-hidden="true"
          >
            {showGuides
              ? emptyRects.map((rect, index) => (
                  <div
                    key={`empty-${index}`}
                    className="absolute border border-dashed border-neutral-400/80"
                    data-guide="empty"
                    style={{
                      top: rect.top,
                      left: rect.left,
                      width: rect.width,
                      height: rect.height,
                    }}
                  />
                ))
              : null}
            {showGuides && hoverRect ? (
              <div
                className="absolute border-2 border-emerald-500 bg-emerald-500/5"
                data-guide="hover"
                style={{
                  top: hoverRect.top,
                  left: hoverRect.left,
                  width: hoverRect.width,
                  height: hoverRect.height,
                }}
              />
            ) : null}
            {showGuides && parentOverlay ? (
              <ParentOutline
                rect={parentOverlay.rect}
                label={parentOverlay.name}
                size={formatBoxSize(parentOverlay.rect.width, parentOverlay.rect.height)}
              />
            ) : null}
            {showGuides && overlay ? (
              <div
                className="absolute border-2 border-blue-500 bg-blue-500/5"
                data-guide="selected"
                style={{
                  top: overlay.top,
                  left: overlay.left,
                  width: overlay.width,
                  height: overlay.height,
                }}
              />
            ) : null}
            {showGuides && overlay && boxModel ? (
              <BoxModelOverlay model={boxModel} name={selectedNode?.name} />
            ) : null}
            {showGridLines && overlay && gridLines
              ? gridLines.vertical.map((left, index) => (
                  <div
                    key={`gv-${index}`}
                    className="absolute w-px bg-sky-400/80"
                    data-guide="grid-col"
                    style={{ top: overlay.top, left, height: overlay.height }}
                  />
                ))
              : null}
            {showGridLines && overlay && gridLines
              ? gridLines.horizontal.map((top, index) => (
                  <div
                    key={`gh-${index}`}
                    className="absolute h-px bg-sky-400/80"
                    data-guide="grid-row"
                    style={{ top, left: overlay.left, width: overlay.width }}
                  />
                ))
              : null}
            {showGridLines ? (
              <>
                <div
                  className="pointer-events-none absolute top-0 h-3 w-full border-b border-neutral-300/60 bg-white/70 dark:border-neutral-600/60 dark:bg-neutral-900/70"
                  data-guide="ruler-h"
                  title={t('guides.measure')}
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(to right, rgba(120,120,120,0.55) 0 1px, transparent 1px 50px)',
                  }}
                />
                <div
                  className="pointer-events-none absolute h-full w-3 border-e border-neutral-300/60 bg-white/70 dark:border-neutral-600/60 dark:bg-neutral-900/70"
                  data-guide="ruler-v"
                  style={{
                    top: 0,
                    ...(rtl ? { right: 0 } : { left: 0 }),
                    backgroundImage:
                      'repeating-linear-gradient(to bottom, rgba(120,120,120,0.55) 0 1px, transparent 1px 50px)',
                  }}
                />
              </>
            ) : null}
            {showGridLines && overlay && selectedNode ? (
              <CanvasGuides
                styles={selectedStyles}
                node={selectedNode}
                rect={overlay}
                zoom={zoom}
                rtl={rtl}
                onPreview={(style) => postToFrame(buildPreviewStyleRequest(selectedNode.id, style))}
                onPreviewClear={() => postToFrame(buildClearPreviewRequest(selectedNode.id))}
                onCommit={(style) => updateNodeById(selectedNode.id, { style })}
              />
            ) : null}
            {measureTarget
              ? measures.map((segment, index) =>
                  segment.axis === 'horizontal' ? (
                    <div key={`mh-${index}`} className="pointer-events-none absolute">
                      <div
                        className="absolute h-px bg-emerald-500"
                        style={{
                          top: segment.at,
                          left: Math.min(segment.start, segment.end),
                          width: segment.length,
                        }}
                      />
                      <span
                        className="absolute -translate-x-1/2 -translate-y-1/2 rounded bg-emerald-600 px-1 text-[10px] text-white"
                        style={{
                          top: segment.at,
                          left: (segment.start + segment.end) / 2,
                        }}
                      >
                        {Math.round(segment.length)}px
                      </span>
                    </div>
                  ) : (
                    <div key={`mv-${index}`} className="pointer-events-none absolute">
                      <div
                        className="absolute w-px bg-emerald-500"
                        style={{
                          left: segment.at,
                          top: Math.min(segment.start, segment.end),
                          height: segment.length,
                        }}
                      />
                      <span
                        className="absolute -translate-x-1/2 -translate-y-1/2 rounded bg-emerald-600 px-1 text-[10px] text-white"
                        style={{
                          left: segment.at,
                          top: (segment.start + segment.end) / 2,
                        }}
                      >
                        {Math.round(segment.length)}px
                      </span>
                    </div>
                  ),
                )
              : null}
            {showGuides && overlay && selectedNode && selectedNode.id !== page?.root.id ? (
              <SelectionToolbar
                node={selectedNode}
                rect={overlay}
                frameWidth={width}
                rtl={rtl}
                size={formatBoxSize(overlay.width, overlay.height)}
              />
            ) : null}
            {dropBox ? (
              <div
                className={
                  dropBox.kind === 'inside'
                    ? 'absolute border-2 border-blue-500 bg-blue-500/10'
                    : 'absolute bg-blue-500'
                }
                style={{
                  top: dropBox.top,
                  left: dropBox.left,
                  width: dropBox.width,
                  height: dropBox.height,
                }}
              />
            ) : null}
          </div>
        )}
      </div>
      {menu ? <ContextMenu menu={menu} onClose={closeMenu} /> : null}
    </div>
  )
}
