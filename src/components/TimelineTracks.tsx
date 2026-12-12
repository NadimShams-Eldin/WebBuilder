import { useRef, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { useI18n } from '../editor/useI18n.ts'
import {
  addKeyframe,
  moveKeyframe,
  pxToSeconds,
  removeKeyframe,
  secondsToPx,
  type TimelineTrack,
} from '../editor/timeline.ts'
import type { AnimationKeyframe } from '../editor/types.ts'

function TrackRow({
  track,
  top,
  selected,
  onSelect,
  onTiming,
  onKeyframes,
  t,
}: {
  track: TimelineTrack
  top: number
  selected: boolean
  onSelect: () => void
  onTiming: (delay: number, duration: number) => void
  onKeyframes: (frames: AnimationKeyframe[]) => void
  t: (key: string) => string
}) {
  const left = secondsToPx(track.start)
  const width = Math.max(8, secondsToPx(track.end - track.start))

  return (
    <div className="absolute h-7" style={{ top, left: 0, right: 0 }} onClick={onSelect}>
      <div
        className={`absolute top-1 h-5 rounded-sm ${
          selected ? 'bg-blue-500' : 'bg-blue-300 dark:bg-blue-700'
        }`}
        data-guide="track-bar"
        style={{ left, width }}
        onPointerDown={(event) => {
          event.stopPropagation()
          onSelect()
          const startX = event.clientX
          const origin = track.start
          const move = (moveEvent: PointerEvent) => {
            const delta = pxToSeconds(moveEvent.clientX - startX)
            onTiming(Math.max(0, origin + delta), track.animation.duration)
          }
          const up = () => {
            window.removeEventListener('pointermove', move)
            window.removeEventListener('pointerup', up)
          }
          window.addEventListener('pointermove', move)
          window.addEventListener('pointerup', up)
        }}
        onDoubleClick={(event) => {
          event.stopPropagation()
          const at = Math.min(1, Math.max(0, event.nativeEvent.offsetX / Math.max(width, 1)))
          onKeyframes(addKeyframe(track.keyframes, track.animation.effect, at))
        }}
      >
        {track.keyframes.map((frame) => (
          <button
            key={frame.at}
            type="button"
            title={
              frame.at === 0 || frame.at === 1
                ? `${Math.round(frame.at * 100)}%`
                : t('tl.removeKeyframe')
            }
            className="absolute top-0.5 h-4 w-1.5 -translate-x-1/2 rounded-sm bg-white shadow-sm"
            style={{ left: `${frame.at * 100}%` }}
            data-guide="keyframe"
            role="slider"
            aria-label={t('tl.keyframe')}
            aria-valuenow={Math.round(frame.at * 100)}
            tabIndex={0}
            onPointerDown={(event) => {
              event.stopPropagation()
              const bar = (event.currentTarget.parentElement as HTMLElement).getBoundingClientRect()
              let frames = track.keyframes
              let currentAt = frame.at
              const move = (moveEvent: PointerEvent) => {
                const at = Math.min(1, Math.max(0, (moveEvent.clientX - bar.left) / bar.width))
                frames = moveKeyframe(frames, track.animation.effect, currentAt, at)
                currentAt = at
                onKeyframes(frames)
              }
              const up = () => {
                window.removeEventListener('pointermove', move)
                window.removeEventListener('pointerup', up)
              }
              window.addEventListener('pointermove', move)
              window.addEventListener('pointerup', up)
            }}
            onDoubleClick={(event) => {
              event.stopPropagation()
              if (frame.at === 0 || frame.at === 1) return
              onKeyframes(removeKeyframe(track.keyframes, track.animation.effect, frame.at))
            }}
          />
        ))}
      </div>
    </div>
  )
}

/** The track list, the time ruler, the keyframe lanes and the playhead. */
export function TimelineTracks({
  tracks,
  duration,
  width,
  playhead,
  selectedId,
  onSelect,
  onSeek,
  onTiming,
  onKeyframes,
  labels,
}: {
  tracks: TimelineTrack[]
  duration: number
  width: number
  playhead: number
  selectedId: string | null
  onSelect: (id: string) => void
  onSeek: (event: ReactPointerEvent<HTMLDivElement>) => void
  onTiming: (track: TimelineTrack, delay: number, durationValue: number) => void
  onKeyframes: (track: TimelineTrack, keyframes: AnimationKeyframe[]) => void
  labels: { empty: ReactNode; playhead: ReactNode }
}) {
  const { t } = useI18n()
  const rulerRef = useRef<HTMLDivElement>(null)

  if (tracks.length === 0) {
    return (
      <p className="flex flex-1 items-center justify-center px-4 text-xs text-neutral-500 dark:text-neutral-400">
        {labels.empty}
      </p>
    )
  }

  return (
    <div className="flex min-h-0 flex-1">
      <ul className="w-40 shrink-0 overflow-y-auto border-e border-neutral-200 dark:border-neutral-800">
        {tracks.map((track) => (
          <li key={track.id}>
            <button
              type="button"
              onClick={() => onSelect(track.id)}
              className={`flex h-7 w-full items-center truncate px-3 text-start text-[11px] ${
                selectedId === track.id
                  ? 'bg-blue-50 text-blue-800 dark:bg-blue-950 dark:text-blue-200'
                  : 'text-neutral-600 hover:bg-neutral-50 dark:text-neutral-300 dark:hover:bg-neutral-800'
              }`}
            >
              {track.name}
            </button>
          </li>
        ))}
      </ul>
      <div
        ref={rulerRef}
        dir="ltr"
        className="relative min-w-0 flex-1 select-none overflow-auto"
        onPointerDown={onSeek}
      >
        <div
          className="sticky top-0 z-10 h-5 border-b border-neutral-100 bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-950"
          style={{ width }}
        >
          {Array.from({ length: Math.floor(duration) + 1 }, (_, second) => (
            <span
              key={second}
              className="absolute top-0.5 text-[10px] text-neutral-500 dark:text-neutral-400"
              style={{ left: secondsToPx(second) + 4 }}
            >
              {second}s
            </span>
          ))}
        </div>
        <div className="relative" style={{ width, minHeight: tracks.length * 28 }}>
          {tracks.map((track, index) => (
            <TrackRow
              key={track.id}
              top={index * 28}
              track={track}
              selected={selectedId === track.id}
              onSelect={() => onSelect(track.id)}
              onTiming={(delay, durationValue) => onTiming(track, delay, durationValue)}
              onKeyframes={(keyframes) => onKeyframes(track, keyframes)}
              t={t}
            />
          ))}
          <div
            className="pointer-events-none absolute inset-y-0 z-20 w-px bg-red-500"
            style={{ left: secondsToPx(playhead) }}
          />
        </div>
      </div>
    </div>
  )
}
