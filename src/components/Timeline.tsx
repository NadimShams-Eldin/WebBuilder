import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { selectActivePage, useEditorStore } from '../editor/store.ts'
import { findNode } from '../editor/tree.ts'
import type { AnimationKeyframe } from '../editor/types.ts'
import {
  collectTimelineTracks,
  createDefaultAnimation,
  patchTrackTiming,
  pxToSeconds,
  secondsToPx,
  timelineDuration,
  type TimelineTrack,
} from '../editor/timeline.ts'
import { useI18n } from '../editor/useI18n.ts'
import { TimelineHeader } from './TimelineHeader'
import { TimelineTracks } from './TimelineTracks'

/**
 * The animation timeline. The playback clock lives here; the ruler, the lanes
 * and the playhead live in TimelineTracks, and the toolbar in TimelineHeader.
 */
export function Timeline() {
  const { t } = useI18n()
  const open = useEditorStore((s) => s.timelineOpen)
  const setTimelineOpen = useEditorStore((s) => s.setTimelineOpen)
  const playhead = useEditorStore((s) => s.playhead)
  const setPlayhead = useEditorStore((s) => s.setPlayhead)
  const selectedId = useEditorStore((s) => s.selectedId)
  const setSelectedId = useEditorStore((s) => s.setSelectedId)
  const updateNodeById = useEditorStore((s) => s.updateNodeById)
  const page = useEditorStore(selectActivePage)
  const [playing, setPlaying] = useState(false)
  const playheadRef = useRef(playhead)

  useEffect(() => {
    playheadRef.current = playhead
  }, [playhead])

  const tracks = useMemo(() => (page ? collectTimelineTracks(page.root) : []), [page])
  const duration = timelineDuration(tracks)

  useEffect(() => {
    if (!playing) return
    let frame = 0
    let last = performance.now()
    const tick = (now: number) => {
      const delta = (now - last) / 1000
      last = now
      const next = playheadRef.current + delta
      if (next >= duration) {
        useEditorStore.getState().setPlayhead(duration)
        setPlaying(false)
        return
      }
      useEditorStore.getState().setPlayhead(next)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing, duration])

  if (!open) return null

  const seekFromEvent = (event: ReactPointerEvent<HTMLDivElement>) => {
    const el = (event.currentTarget as HTMLDivElement).querySelector<HTMLDivElement>('[dir="ltr"]')
    const ruler = el ?? event.currentTarget
    const rect = ruler.getBoundingClientRect()
    const x = event.clientX - rect.left + ruler.scrollLeft
    setPlayhead(Math.min(duration, pxToSeconds(x)))
    setPlaying(false)
  }

  const addToSelected = () => {
    if (!selectedId || !page) return
    const node = findNode(page.root, selectedId)
    if (!node || node.animation) return
    updateNodeById(selectedId, { animation: createDefaultAnimation() })
  }

  const applyTiming = (track: TimelineTrack, delay: number, durationValue: number) => {
    updateNodeById(track.id, {
      animation: patchTrackTiming(track.animation, { delay, duration: durationValue }),
    })
  }

  const applyKeyframes = (track: TimelineTrack, keyframes: AnimationKeyframe[]) => {
    updateNodeById(track.id, { animation: { ...track.animation, keyframes } })
  }

  const selectedHasAnimation = Boolean(
    page && selectedId && findNode(page.root, selectedId)?.animation,
  )

  return (
    <section className="flex h-44 shrink-0 flex-col border-t border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
      <TimelineHeader
        playhead={playhead}
        playing={playing}
        canPlay={tracks.length > 0}
        canAdd={Boolean(selectedId) && !selectedHasAnimation}
        onTogglePlay={() => setPlaying((value) => !value)}
        onAdd={addToSelected}
        onClose={() => {
          setPlaying(false)
          setTimelineOpen(false)
        }}
        labels={{
          title: t('tl.title'),
          play: t('tl.play'),
          pause: t('tl.pause'),
          add: t('anim.add'),
          seconds: t('tl.seconds'),
          close: t('tl.close'),
        }}
      />

      <TimelineTracks
        tracks={tracks}
        duration={duration}
        width={secondsToPx(duration)}
        playhead={playhead}
        selectedId={selectedId}
        onSelect={setSelectedId}
        onSeek={seekFromEvent}
        onTiming={applyTiming}
        onKeyframes={applyKeyframes}
        labels={{ empty: t('tl.empty'), playhead: t('tl.seconds') }}
      />
    </section>
  )
}
