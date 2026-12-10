import { useI18n } from '../editor/useI18n.ts'
import type { Node } from '../editor/types.ts'
import type { GuideRect } from './CanvasGuides.tsx'
import { GapSlider } from './GapSlider.tsx'
import type { GuideDrag } from './useGuideDrag.ts'

const JUSTIFY_OPTIONS = ['flex-start', 'center', 'flex-end', 'space-between', 'space-around']
const ALIGN_OPTIONS = ['stretch', 'flex-start', 'center', 'flex-end']

function FlexPreview({ value }: { value: string }) {
  const isStretch = value === 'stretch'
  return (
    <span
      className="flex h-3 w-4 rounded-[2px] border border-current/40 p-[1px]"
      style={{
        justifyContent: JUSTIFY_OPTIONS.includes(value) ? value : 'flex-start',
        alignItems: ALIGN_OPTIONS.includes(value) ? value : 'center',
        gap: '1px',
        opacity: 0.8,
      }}
    >
      {[0, 1, 2].map((index) => (
        <span
          key={index}
          className="rounded-[1px] bg-current"
          style={{ width: '2px', height: isStretch ? '100%' : '60%' }}
        />
      ))}
    </span>
  )
}

function FlexOption({
  value,
  active,
  onSelect,
}: {
  value: string
  active: boolean
  onSelect: (value: string) => void
}) {
  return (
    <button
      type="button"
      title={value}
      aria-label={value}
      onClick={() => onSelect(value)}
      className={`flex h-5 w-6 items-center justify-center rounded hover:bg-neutral-100 dark:hover:bg-neutral-800 ${
        active ? 'bg-violet-100 dark:bg-violet-900' : ''
      }`}
    >
      <FlexPreview value={value} />
    </button>
  )
}

/** The overlay shown for flex containers: justify and align presets plus gap. */
export function FlexGuides({
  node,
  rect,
  rtl,
  columnGap,
  rowGap,
  drag,
  onPreview,
  onCommit,
}: {
  node: Node
  rect: GuideRect
  rtl: boolean
  columnGap: number
  rowGap: number
  drag: GuideDrag
  onPreview: (style: Record<string, string>) => void
  onCommit: (style: Record<string, string>) => void
}) {
  const { t } = useI18n()
  return (
    <div
      className="pointer-events-auto absolute top-1 flex flex-wrap items-center gap-1 rounded-md border border-violet-300 bg-white/95 p-1 shadow-sm dark:border-violet-700 dark:bg-neutral-900/95"
      style={{ ...(rtl ? { right: 4 } : { left: 4 }), maxWidth: rect.width - 8 }}
      data-guide="flex-guides"
    >
      <span className="px-0.5 text-[10px] text-neutral-500 dark:text-neutral-400">
        {t('guides.justify')}
      </span>
      {JUSTIFY_OPTIONS.map((value) => (
        <FlexOption
          key={value}
          value={value}
          active={node.style.justifyContent === value}
          onSelect={(next) => onCommit({ justifyContent: next })}
        />
      ))}
      <span className="mx-1 h-4 w-px bg-neutral-200 dark:bg-neutral-700" />
      <span className="px-0.5 text-[10px] text-neutral-500 dark:text-neutral-400">
        {t('guides.align')}
      </span>
      {ALIGN_OPTIONS.map((value) => (
        <FlexOption
          key={value}
          value={value}
          active={node.style.alignItems === value}
          onSelect={(next) => onCommit({ alignItems: next })}
        />
      ))}
      <GapSlider
        axis="flex"
        columnGap={columnGap}
        rowGap={rowGap}
        readout={drag.hud}
        onPreview={onPreview}
        drag={drag}
      />
    </div>
  )
}
