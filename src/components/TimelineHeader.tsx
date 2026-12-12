import type { ReactNode } from 'react'

/** The timeline toolbar: play/pause, add animation, time readout, close. */
export function TimelineHeader({
  playhead,
  playing,
  canPlay,
  canAdd,
  onTogglePlay,
  onAdd,
  onClose,
  labels,
}: {
  playhead: number
  playing: boolean
  canPlay: boolean
  canAdd: boolean
  onTogglePlay: () => void
  onAdd: () => void
  onClose: () => void
  labels: {
    title: ReactNode
    play: ReactNode
    pause: ReactNode
    add: ReactNode
    seconds: ReactNode
    close: ReactNode
  }
}) {
  return (
    <header className="flex items-center gap-2 border-b border-neutral-200 px-3 py-1.5 text-xs dark:border-neutral-800">
      <span className="font-semibold text-neutral-700 dark:text-neutral-200">{labels.title}</span>
      <button
        type="button"
        className="rounded px-2 py-0.5 hover:bg-neutral-100 disabled:opacity-40 dark:hover:bg-neutral-800"
        onClick={onTogglePlay}
        disabled={!canPlay}
      >
        {playing ? labels.pause : labels.play}
      </button>
      <button
        type="button"
        className="rounded px-2 py-0.5 hover:bg-neutral-100 disabled:opacity-40 dark:hover:bg-neutral-800"
        onClick={onAdd}
        disabled={!canAdd}
      >
        {labels.add}
      </button>
      <span className="ms-auto font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
        {playhead.toFixed(2)}
        {labels.seconds}
      </span>
      <button
        type="button"
        className="rounded px-2 py-0.5 text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800"
        onClick={onClose}
      >
        {labels.close}
      </button>
    </header>
  )
}
