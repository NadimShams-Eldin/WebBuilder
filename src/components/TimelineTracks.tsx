import {
  Fragment,
  useRef,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type RefObject,
} from 'react'
import { useI18n } from '../editor/useI18n.ts'
import {
  addKeyframe,
  keyframeMove,
  moveKeyframe,
  nudgeKeyframe,
  pxToSeconds,
  removeKeyframe,
  secondsToPx,
  type TimelineTrack,
} from '../editor/timeline.ts'
import type { AnimationKeyframe } from '../editor/types.ts'

/** The keyboard step of a keyframe is a decision of the timeline model, the
 *  component only applies it. */
function TrackLane({
  top,
  selected,
  label,
  onSelect,
}: {
  top: number
  selected: boolean
  label: string
  onSelect: () => void
}) {
  return (
    <div
      className="absolute h-7 focus-visible:outline-2 focus-visible:outline-blue-500"
      style={{ top, left: 0, right: 0 }}
      role="button"
      tabIndex={0}
      aria-label={label}
      aria-pressed={selected}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return
        event.preventDefault()
        onSelect()
      }}
    />
  )
}

/** The visible track: the mouse drags it to change the timing and a double
 *  click adds a keyframe on it. */
function TrackBar({
  track,
  top,
  left,
  width,
  selected,
  onSelect,
  onTiming,
  onKeyframes,
}: {
  track: TimelineTrack
  top: number
  left: number
  width: number
  selected: boolean
  onSelect: () => void
  onTiming: (delay: number, duration: number) => void
  onKeyframes: (frames: AnimationKeyframe[]) => void
}) {
  return (
    <div
      className={`absolute h-5 rounded-sm ${
        selected ? 'bg-blue-500' : 'bg-blue-300 dark:bg-blue-700'
      }`}
      data-guide="track-bar"
      style={{ top, left, width }}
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
    />
  )
}

/** One keyframe, a slider the keyboard can move. It sits next to the track
 *  instead of inside it, so the track stays a plain button. */
function KeyframeSlider({
  track,
  frame,
  top,
  left,
  barLeft,
  barWidth,
  containerRef,
  onKeyframes,
  t,
}: {
  track: TimelineTrack
  frame: AnimationKeyframe
  top: number
  left: number
  barLeft: number
  barWidth: number
  containerRef: RefObject<HTMLDivElement | null>
  onKeyframes: (frames: AnimationKeyframe[]) => void
  t: (key: string) => string
}) {
  const percent = Math.round(frame.at * 100)
  return (
    <button
      type="button"
      title={
        frame.at === 0 || frame.at === 1 ? `${Math.round(frame.at * 100)}%` : t('tl.removeKeyframe')
      }
      className="absolute h-4 w-1.5 -translate-x-1/2 rounded-sm bg-white shadow-sm"
      style={{ top, left }}
      data-guide="keyframe"
      role="slider"
      aria-label={t('tl.keyframe')}
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuetext={`${percent}%`}
      tabIndex={0}
      onKeyDown={(event) => {
        const move = keyframeMove(event.key, event.shiftKey)
        if (!move) return
        event.preventDefault()
        const target = move.kind === 'step' ? frame.at + move.delta : move.kind === 'start' ? 0 : 1
        onKeyframes(
          nudgeKeyframe(track.keyframes, track.animation.effect, frame.at, target - frame.at),
        )
      }}
      onPointerDown={(event) => {
        event.stopPropagation()
        const container = containerRef.current
        if (!container) return
        const barOrigin = container.getBoundingClientRect().left + barLeft
        let frames = track.keyframes
        let currentAt = frame.at
        const move = (moveEvent: PointerEvent) => {
          const at = Math.min(1, Math.max(0, (moveEvent.clientX - barOrigin) / barWidth))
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
  const lanesRef = useRef<HTMLDivElement>(null)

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
        <div ref={lanesRef} className="relative" style={{ width, minHeight: tracks.length * 28 }}>
          {tracks.map((track, index) => {
            const barLeft = secondsToPx(track.start)
            const barWidth = Math.max(8, secondsToPx(track.end - track.start))
            return (
              <Fragment key={track.id}>
                <TrackLane
                  top={index * 28}
                  selected={selectedId === track.id}
                  label={`${t('tl.track')}: ${track.name}`}
                  onSelect={() => onSelect(track.id)}
                />
                <TrackBar
                  track={track}
                  top={index * 28 + 4}
                  left={barLeft}
                  width={barWidth}
                  selected={selectedId === track.id}
                  onSelect={() => onSelect(track.id)}
                  onTiming={(delay, durationValue) => onTiming(track, delay, durationValue)}
                  onKeyframes={(keyframes) => onKeyframes(track, keyframes)}
                />
                {track.keyframes.map((frame, frameIndex) => (
                  <KeyframeSlider
                    key={`${track.id}:${frameIndex}`}
                    track={track}
                    frame={frame}
                    top={index * 28 + 6}
                    left={barLeft + frame.at * barWidth}
                    barLeft={barLeft}
                    barWidth={barWidth}
                    containerRef={lanesRef}
                    onKeyframes={(keyframes) => onKeyframes(track, keyframes)}
                    t={t}
                  />
                ))}
              </Fragment>
            )
          })}
          <div
            className="pointer-events-none absolute inset-y-0 z-20 w-px bg-red-500"
            style={{ left: secondsToPx(playhead) }}
          />
        </div>
      </div>
    </div>
  )
}
