import type { KeyboardEvent as ReactKeyboardEvent } from 'react'
import { useI18n } from '../editor/useI18n.ts'
import type { GuideRect } from './CanvasGuides.tsx'
import { GapSlider } from './GapSlider.tsx'
import type { GuideDrag } from './useGuideDrag.ts'

const CONTROL_CLASS =
  'pointer-events-auto flex h-5 items-center gap-0.5 rounded border border-neutral-300 bg-white/95 px-1 text-[10px] text-neutral-700 shadow-sm dark:border-neutral-600 dark:bg-neutral-900/95 dark:text-neutral-200'

const BUTTON_CLASS =
  'flex h-4 w-4 items-center justify-center rounded text-[11px] leading-none hover:bg-neutral-100 dark:hover:bg-neutral-800'

type Preview = (style: Record<string, string>) => void

function TrackDivider({
  axis,
  index,
  position,
  sizes,
  max,
  drag,
  onPreview,
}: {
  axis: 'column' | 'row'
  index: number
  position: number
  sizes: number[]
  max: number
  drag: GuideDrag
  onPreview: Preview
}) {
  const { t } = useI18n()
  const vertical = axis === 'column'
  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const decrease = vertical ? 'ArrowLeft' : 'ArrowUp'
    const increase = vertical ? 'ArrowRight' : 'ArrowDown'
    if (event.key !== decrease && event.key !== increase) return
    event.preventDefault()
    const sign = event.key === decrease ? -1 : 1
    const next = sizes.map((size, i) => (i === index ? size + sign * 8 : size))
    const rendered = next.map((size) => `${Math.round(size)}px`).join(' ')
    onPreview(vertical ? { gridTemplateColumns: rendered } : { gridTemplateRows: rendered })
  }
  return (
    <div
      role="slider"
      aria-orientation={vertical ? 'vertical' : 'horizontal'}
      aria-label={t(vertical ? 'guides.resizeColumn' : 'guides.resizeRow')}
      aria-valuenow={Math.round(sizes[index] ?? 0)}
      aria-valuemin={24}
      aria-valuemax={Math.round(max)}
      tabIndex={0}
      title={t(vertical ? 'guides.resizeColumn' : 'guides.resizeRow')}
      data-guide={vertical ? 'grid-divider' : 'grid-divider-row'}
      onKeyDown={onKeyDown}
      onPointerDown={drag.startTrack(axis, index)}
      onPointerMove={drag.onTrackMove}
      onPointerUp={drag.endDrag}
      onPointerCancel={drag.endDrag}
      className={
        vertical
          ? 'group pointer-events-auto absolute top-0 flex h-full w-2 -translate-x-1/2 cursor-col-resize justify-center'
          : 'group pointer-events-auto absolute left-0 flex w-full -translate-y-1/2 cursor-row-resize items-center'
      }
      style={vertical ? { left: position } : { top: position }}
    >
      <span
        className={
          vertical
            ? 'my-2 w-0.5 rounded bg-sky-500/60 transition-colors group-hover:bg-sky-500'
            : 'mx-2 h-0.5 flex-1 rounded bg-sky-500/50 transition-colors group-hover:bg-sky-500'
        }
      />
    </div>
  )
}

function TrackControl({
  kind,
  count,
  onAdd,
  onRemove,
}: {
  kind: 'column' | 'row'
  count: number
  onAdd: () => void
  onRemove: () => void
}) {
  const { t } = useI18n()
  const label = kind === 'column' ? 'guides.columns' : 'guides.rows'
  const add = kind === 'column' ? 'guides.addColumn' : 'guides.addRow'
  const remove = kind === 'column' ? 'guides.removeColumn' : 'guides.removeRow'
  return (
    <div className={CONTROL_CLASS}>
      <span className="px-0.5 text-neutral-500 dark:text-neutral-400">{t(label)}</span>
      <button
        type="button"
        className={BUTTON_CLASS}
        onClick={onRemove}
        title={t(remove)}
        aria-label={t(remove)}
      >
        −
      </button>
      <span className="min-w-3 text-center font-medium">{count}</span>
      <button
        type="button"
        className={BUTTON_CLASS}
        onClick={onAdd}
        title={t(add)}
        aria-label={t(add)}
      >
        +
      </button>
    </div>
  )
}

/** The overlay shown for grid containers: track dividers, track counts, gap. */
export function GridGuides({
  rect,
  rtl,
  columnSizes,
  rowSizes,
  lines,
  columnGap,
  rowGap,
  drag,
  onPreview,
  onAddColumn,
  onRemoveColumn,
  onAddRow,
  onRemoveRow,
}: {
  rect: GuideRect
  rtl: boolean
  columnSizes: number[]
  rowSizes: number[]
  lines: { vertical: number[]; horizontal: number[] }
  columnGap: number
  rowGap: number
  drag: GuideDrag
  onPreview: Preview
  onAddColumn: () => void
  onRemoveColumn: () => void
  onAddRow: () => void
  onRemoveRow: () => void
}) {
  return (
    <>
      {lines.vertical.map((left, index) => (
        <TrackDivider
          key={`divider-${index}`}
          axis="column"
          index={index}
          position={left}
          sizes={columnSizes}
          max={rect.width}
          drag={drag}
          onPreview={onPreview}
        />
      ))}
      {lines.horizontal.map((top, index) => (
        <TrackDivider
          key={`divider-row-${index}`}
          axis="row"
          index={index}
          position={top}
          sizes={rowSizes}
          max={rect.height}
          drag={drag}
          onPreview={onPreview}
        />
      ))}

      <div
        className="pointer-events-auto absolute top-1 flex flex-wrap items-start gap-1"
        style={{ ...(rtl ? { right: 4 } : { left: 4 }), maxWidth: rect.width - 8 }}
      >
        <TrackControl
          kind="column"
          count={columnSizes.length}
          onAdd={onAddColumn}
          onRemove={onRemoveColumn}
        />
        <TrackControl kind="row" count={rowSizes.length} onAdd={onAddRow} onRemove={onRemoveRow} />
        <GapSlider
          axis="grid"
          columnGap={columnGap}
          rowGap={rowGap}
          readout={drag.hud}
          onPreview={onPreview}
          drag={drag}
        />
      </div>
    </>
  )
}
