import type { PointerEvent as ReactPointerEvent } from 'react'
import { useI18n } from '../editor/useI18n.ts'

const CONTROL_CLASS =
  'pointer-events-auto flex h-5 items-center gap-0.5 rounded border border-neutral-300 bg-white/95 px-1 text-[10px] text-neutral-700 shadow-sm dark:border-neutral-600 dark:bg-neutral-900/95 dark:text-neutral-200'

/** The draggable gap readout shared by the grid and flex overlays. */
export function GapSlider({
  axis,
  columnGap,
  rowGap,
  readout,
  onPreview,
  drag,
}: {
  axis: 'grid' | 'flex'
  columnGap: number
  rowGap: number
  readout: string | null
  onPreview: (style: Record<string, string>) => void
  drag: {
    startGap: (axis: 'grid' | 'flex') => (event: ReactPointerEvent<HTMLElement>) => void
    onGapMove: (event: ReactPointerEvent<HTMLElement>) => void
    endDrag: (event: ReactPointerEvent<HTMLElement>, cancelled?: boolean) => void
  }
}) {
  const { t } = useI18n()
  const value =
    readout ??
    (axis === 'grid'
      ? `${Math.round(columnGap)} / ${Math.round(rowGap)}`
      : `${Math.round(columnGap)}px`)
  return (
    <div
      className={`${CONTROL_CLASS} cursor-col-resize`}
      role="slider"
      aria-label={t('guides.gap')}
      aria-valuenow={Math.round(columnGap)}
      aria-valuemin={0}
      aria-valuemax={96}
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
        event.preventDefault()
        const sign = event.key === 'ArrowLeft' ? -1 : 1
        onPreview({ gap: `${Math.max(0, columnGap + sign * 8)}px` })
      }}
      title={t('guides.gap')}
      onPointerDown={drag.startGap(axis)}
      onPointerMove={drag.onGapMove}
      onPointerUp={drag.endDrag}
      onPointerCancel={drag.endDrag}
    >
      <span className="text-neutral-500 dark:text-neutral-400">{t('guides.gap')}</span>
      <span className="font-medium">{value}</span>
    </div>
  )
}
