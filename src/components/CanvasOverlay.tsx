import { formatBoxSize } from '../editor/boxModel.ts'
import type { BoxModel } from '../editor/boxModel.ts'
import type { Node, NodeStyle } from '../editor/types.ts'
import { useI18n } from '../editor/useI18n.ts'
import { BoxModelOverlay, ParentOutline } from './BoxModelOverlay'
import { CanvasGuides } from './CanvasGuides'
import { SelectionToolbar } from './SelectionToolbar'

export type Rect = { top: number; left: number; width: number; height: number }

/** Dashed hints on containers with no children yet. */
export function EmptyContainerHints({ rects }: { rects: Rect[] }) {
  if (rects.length === 0) return null
  return (
    <>
      {rects.map((rect, index) => (
        <div
          key={`empty-${index}`}
          className="absolute border border-dashed border-neutral-400/80"
          data-guide="empty"
          style={{ top: rect.top, left: rect.left, width: rect.width, height: rect.height }}
        />
      ))}
    </>
  )
}

/** Emerald outline over the node under the cursor. */
export function HoverOutline({ rect }: { rect: Rect }) {
  return (
    <div
      className="absolute border-2 border-emerald-500 bg-emerald-500/5"
      data-guide="hover"
      style={{ top: rect.top, left: rect.left, width: rect.width, height: rect.height }}
    />
  )
}

/** Blue outline over the selected node. */
export function SelectedOutline({ rect }: { rect: Rect }) {
  return (
    <div
      className="absolute border-2 border-blue-500 bg-blue-500/5"
      data-guide="selected"
      style={{ top: rect.top, left: rect.left, width: rect.width, height: rect.height }}
    />
  )
}

/** Guide grid lines drawn from the measured template of the selection. */
export function GridLineOverlay({
  rect,
  lines,
}: {
  rect: Rect
  lines: { vertical: number[]; horizontal: number[] }
}) {
  return (
    <>
      {lines.vertical.map((left, index) => (
        <div
          key={`gv-${index}`}
          className="absolute w-px bg-sky-400/80"
          data-guide="grid-col"
          style={{ top: rect.top, left, height: rect.height }}
        />
      ))}
      {lines.horizontal.map((top, index) => (
        <div
          key={`gh-${index}`}
          className="absolute h-px bg-sky-400/80"
          data-guide="grid-row"
          style={{ top, left: rect.left, width: rect.width }}
        />
      ))}
    </>
  )
}

/** Rulers along the top and inline-start edges of the canvas. */
export function CanvasRulers({ rtl }: { rtl: boolean }) {
  const { t } = useI18n()
  return (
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
  )
}

export type MeasureSegment = {
  axis: 'horizontal' | 'vertical'
  at: number
  start: number
  end: number
  length: number
}

/** Alt-drag measurement readouts drawn between two guide points. */
export function MeasureSegments({ segments }: { segments: MeasureSegment[] }) {
  if (segments.length === 0) return null
  return (
    <>
      {segments.map((segment, index) =>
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
              style={{ top: segment.at, left: (segment.start + segment.end) / 2 }}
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
              style={{ left: segment.at, top: (segment.start + segment.end) / 2 }}
            >
              {Math.round(segment.length)}px
            </span>
          </div>
        ),
      )}
    </>
  )
}

/** Drop target highlight while dragging a block or layer. */
export function DropIndicator({
  box,
}: {
  box: { kind: string; top: number; left: number; width: number; height: number }
}) {
  return (
    <div
      data-guide="drop"
      className={
        box.kind === 'inside'
          ? 'absolute border-2 border-blue-500 bg-blue-500/10'
          : 'absolute bg-blue-500'
      }
      style={{ top: box.top, left: box.left, width: box.width, height: box.height }}
    />
  )
}

/**
 * The whole non-accessible layer above the canvas iframe. Keeping it in one
 * place leaves Canvas with the iframe, the gestures and the store wiring.
 * It is aria-hidden on purpose: the canvas document is the accessible copy.
 */
export function CanvasOverlayLayer({
  showGuides,
  showGridLines,
  rtl,
  overlay,
  boxModel,
  selectedNode,
  selectedStyles,
  gridLines,
  parentOverlay,
  emptyRects,
  hoverRect,
  measures,
  measureTarget,
  dropBox,
  width,
  zoom,
  rootId,
  onPreview,
  onPreviewClear,
  onCommit,
}: {
  showGuides: boolean
  showGridLines: boolean
  rtl: boolean
  overlay: Rect | null
  boxModel: BoxModel | null
  selectedNode: Node | null
  selectedStyles: Record<string, string>
  gridLines: { vertical: number[]; horizontal: number[] } | null
  parentOverlay: { rect: Rect; name: string } | null
  emptyRects: Rect[]
  hoverRect: Rect | null
  measures: MeasureSegment[]
  measureTarget: Rect | null
  dropBox: { kind: string; top: number; left: number; width: number; height: number } | null
  width: number
  zoom: number
  rootId: string | null
  onPreview: (style: Record<string, string>) => void
  onPreviewClear: () => void
  onCommit: (style: NodeStyle) => void
}) {
  return (
    <div
      className="pointer-events-none absolute inset-0 z-[5]"
      data-overlay="selection"
      aria-hidden="true"
    >
      {showGuides ? <EmptyContainerHints rects={emptyRects} /> : null}
      {showGuides && hoverRect ? <HoverOutline rect={hoverRect} /> : null}
      {showGuides && parentOverlay ? (
        <ParentOutline
          rect={parentOverlay.rect}
          label={parentOverlay.name}
          size={formatBoxSize(parentOverlay.rect.width, parentOverlay.rect.height)}
        />
      ) : null}
      {showGuides && overlay ? <SelectedOutline rect={overlay} /> : null}
      {showGuides && overlay && boxModel ? (
        <BoxModelOverlay model={boxModel} name={selectedNode?.name} />
      ) : null}
      {showGridLines && overlay && gridLines ? (
        <GridLineOverlay rect={overlay} lines={gridLines} />
      ) : null}
      {showGridLines ? <CanvasRulers rtl={rtl} /> : null}
      {showGridLines && overlay && selectedNode ? (
        <CanvasGuides
          styles={selectedStyles}
          node={selectedNode}
          rect={overlay}
          zoom={zoom}
          rtl={rtl}
          onPreview={onPreview}
          onPreviewClear={onPreviewClear}
          onCommit={onCommit}
        />
      ) : null}
      {measureTarget ? <MeasureSegments segments={measures} /> : null}
      {showGuides && overlay && selectedNode && selectedNode.id !== rootId ? (
        <SelectionToolbar
          node={selectedNode}
          rect={overlay}
          frameWidth={width}
          rtl={rtl}
          size={formatBoxSize(overlay.width, overlay.height)}
        />
      ) : null}
      {dropBox ? <DropIndicator box={dropBox} /> : null}
    </div>
  )
}
