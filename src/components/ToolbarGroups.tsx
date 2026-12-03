import {
  ClearIcon,
  DeleteIcon,
  DuplicateIcon,
  GridIcon,
  LeftIcon,
  LocaleIcon,
  MinusIcon,
  PanelLeftIcon,
  PanelRightIcon,
  PlusIcon,
  PreviewIcon,
  RedoIcon,
  RightIcon,
  ThemeIcon,
  TimelineIcon,
  UndoIcon,
} from './toolbarIcons'
import { ToolButton } from './ToolButton'

/** The device and zoom group: step through devices and zoom the canvas. */
export function ToolbarViewport({
  zoom,
  zoomStep,
  zoomMin,
  zoomMax,
  deviceIndex,
  deviceCount,
  deviceWidth,
  onDevice,
  onZoom,
  labels,
}: {
  zoom: number
  zoomStep: number
  zoomMin: number
  zoomMax: number
  deviceIndex: number
  deviceCount: number
  deviceWidth: string
  onDevice: (device: 'desktop' | 'tablet' | 'phone') => void
  onZoom: (zoom: number) => void
  labels: {
    prevDevice: string
    nextDevice: string
    zoomIn: string
    zoomOut: string
    zoomReset: string
    zoomValue: string
  }
}) {
  const order = ['desktop', 'tablet', 'phone'] as const
  const prev = order[Math.max(0, deviceIndex - 1)]
  const next = order[Math.min(order.length - 1, deviceIndex + 1)]

  return (
    <>
      <ToolButton
        title={labels.prevDevice}
        onClick={() => onDevice(prev)}
        disabled={deviceIndex === 0}
      >
        <LeftIcon />
      </ToolButton>
      <span className="min-w-20 text-center text-xs text-neutral-500 dark:text-neutral-400">
        {deviceWidth}
      </span>
      <ToolButton
        title={labels.nextDevice}
        onClick={() => onDevice(next)}
        disabled={deviceIndex === deviceCount - 1}
      >
        <RightIcon />
      </ToolButton>
      <ToolButton
        title={labels.zoomOut}
        onClick={() => onZoom(zoom - zoomStep)}
        disabled={zoom <= zoomMin}
      >
        <MinusIcon />
      </ToolButton>
      <button
        type="button"
        title={labels.zoomReset}
        onClick={() => onZoom(1)}
        className="min-w-10 rounded px-1 text-xs text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800"
      >
        {labels.zoomValue}
      </button>
      <ToolButton
        title={labels.zoomIn}
        onClick={() => onZoom(zoom + zoomStep)}
        disabled={zoom >= zoomMax}
      >
        <PlusIcon />
      </ToolButton>
    </>
  )
}

/** The overlay group: grid guides, timeline, and the two side panels. */
export function ToolbarPanels({
  gridOverlay,
  timelineOpen,
  panels,
  onToggleGrid,
  onToggleTimeline,
  onTogglePanel,
  labels,
}: {
  gridOverlay: boolean
  timelineOpen: boolean
  panels: { left: boolean; right: boolean }
  onToggleGrid: () => void
  onToggleTimeline: () => void
  onTogglePanel: (panel: 'left' | 'right') => void
  labels: { grid: string; timeline: string; panelLeft: string; panelRight: string }
}) {
  return (
    <>
      <ToolButton title={labels.grid} onClick={onToggleGrid} active={gridOverlay}>
        <GridIcon />
      </ToolButton>
      <ToolButton title={labels.timeline} onClick={onToggleTimeline} active={timelineOpen}>
        <TimelineIcon />
      </ToolButton>
      <ToolButton
        title={labels.panelLeft}
        onClick={() => onTogglePanel('left')}
        active={panels.left}
      >
        <PanelLeftIcon />
      </ToolButton>
      <ToolButton
        title={labels.panelRight}
        onClick={() => onTogglePanel('right')}
        active={panels.right}
      >
        <PanelRightIcon />
      </ToolButton>
    </>
  )
}

/** The trailing chrome: theme, language, and the compose/preview switch. */
export function ToolbarChrome({
  preview,
  onTheme,
  onLocale,
  onToggleWorkspace,
  labels,
}: {
  preview: boolean
  onTheme: () => void
  onLocale: () => void
  onToggleWorkspace: () => void
  labels: { theme: string; locale: string; workspace: string }
}) {
  return (
    <div className="ms-auto flex items-center gap-1">
      <ToolButton title={labels.theme} onClick={onTheme}>
        <ThemeIcon />
      </ToolButton>
      <ToolButton title={labels.locale} onClick={onLocale}>
        <LocaleIcon />
      </ToolButton>
      <ToolButton title={labels.workspace} onClick={onToggleWorkspace} active={preview}>
        <PreviewIcon />
      </ToolButton>
    </div>
  )
}

export { ClearIcon, DeleteIcon, DuplicateIcon, RedoIcon, UndoIcon }
