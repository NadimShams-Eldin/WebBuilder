import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { resizeTrackPair, snapValue } from '../editor/canvasGuides.ts'
import type { NodeStyle } from '../editor/types.ts'

export type GuideDragState =
  | {
      kind: 'track'
      axis: 'column' | 'row'
      index: number
      startX: number
      startY: number
      sizes: number[]
      pending: string
      moved: boolean
    }
  | {
      kind: 'gap'
      axis: 'grid' | 'flex'
      startX: number
      startY: number
      columnGap: number
      rowGap: number
      pending: NodeStyle
      moved: boolean
    }

export type GuideDrag = {
  hud: string | null
  startTrack: (
    axis: 'column' | 'row',
    index: number,
  ) => (event: ReactPointerEvent<HTMLElement>) => void
  startGap: (axis: 'grid' | 'flex') => (event: ReactPointerEvent<HTMLElement>) => void
  onTrackMove: (event: ReactPointerEvent<HTMLElement>) => void
  onGapMove: (event: ReactPointerEvent<HTMLElement>) => void
  endDrag: (event: ReactPointerEvent<HTMLElement>, cancelled?: boolean) => void
}

/** The style a completed track or gap drag should commit. */
function dragCommitStyle(state: GuideDragState): NodeStyle {
  if (state.kind === 'track') {
    return state.axis === 'column'
      ? { gridTemplateColumns: state.pending }
      : { gridTemplateRows: state.pending }
  }
  return state.pending
}

/** Owns the pointer gesture that resizes grid tracks and gaps. Kept apart from
 *  the overlay markup so the visual parts stay declarative. */
export function useGuideDrag({
  zoom,
  rtl,
  columnSizes,
  rowSizes,
  columnGap,
  rowGap,
  onPreview,
  onPreviewClear,
  onCommit,
}: {
  zoom: number
  rtl: boolean
  columnSizes: number[]
  rowSizes: number[]
  columnGap: number
  rowGap: number
  onPreview: (style: Record<string, string>) => void
  onPreviewClear: () => void
  onCommit: (style: NodeStyle) => void
}): GuideDrag {
  const drag = useRef<GuideDragState | null>(null)
  const [hud, setHud] = useState<string | null>(null)

  const endDrag = (event: ReactPointerEvent<HTMLElement>, cancelled = false) => {
    const state = drag.current
    if (!state) return
    drag.current = null
    setHud(null)
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    onPreviewClear()
    if (cancelled || !state.moved) return
    onCommit(dragCommitStyle(state))
  }

  const startTrack =
    (axis: 'column' | 'row', index: number) => (event: ReactPointerEvent<HTMLElement>) => {
      event.preventDefault()
      event.stopPropagation()
      const sizes = axis === 'column' ? columnSizes : rowSizes
      if (sizes.length < 2 || sizes[index] === undefined) return
      event.currentTarget.setPointerCapture(event.pointerId)
      drag.current = {
        kind: 'track',
        axis,
        index,
        startX: event.clientX,
        startY: event.clientY,
        sizes,
        pending: sizes.map((size) => `${Math.round(size)}px`).join(' '),
        moved: false,
      }
    }

  const onTrackMove = (event: ReactPointerEvent<HTMLElement>) => {
    const state = drag.current
    if (state?.kind !== 'track') return
    const raw =
      state.axis === 'column'
        ? (event.clientX - state.startX) / zoom
        : (event.clientY - state.startY) / zoom
    const delta = snapValue(state.axis === 'column' && rtl ? -raw : raw, 4)
    if (delta === 0) return
    const next = resizeTrackPair(state.sizes, state.index, delta)
    if (!next) return
    const template = next.map((size) => `${Math.round(size)}px`).join(' ')
    drag.current = { ...state, pending: template, moved: true }
    onPreview(
      state.axis === 'column' ? { gridTemplateColumns: template } : { gridTemplateRows: template },
    )
    setHud(`${Math.round(next[state.index])} × ${Math.round(next[state.index + 1])}`)
  }

  const startGap = (axis: 'grid' | 'flex') => (event: ReactPointerEvent<HTMLElement>) => {
    event.preventDefault()
    event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = {
      kind: 'gap',
      axis,
      startX: event.clientX,
      startY: event.clientY,
      columnGap,
      rowGap,
      pending: {},
      moved: false,
    }
  }

  const onGapMove = (event: ReactPointerEvent<HTMLElement>) => {
    const state = drag.current
    if (state?.kind !== 'gap') return
    const dx = snapValue((event.clientX - state.startX) / zoom, 4)
    const dy = snapValue((event.clientY - state.startY) / zoom, 4)
    if (state.axis === 'flex') {
      if (dx === 0) return
      const gap = Math.max(0, state.columnGap + dx)
      drag.current = { ...state, pending: { gap: `${gap}px` }, moved: true }
      onPreview({ gap: `${gap}px` })
      setHud(`${gap}px`)
      return
    }
    if (dx === 0 && dy === 0) return
    const nextColumn = Math.max(0, state.columnGap + dx)
    const nextRow = Math.max(0, state.rowGap + dy)
    drag.current = {
      ...state,
      pending: { columnGap: `${nextColumn}px`, rowGap: `${nextRow}px` },
      moved: true,
    }
    onPreview({ columnGap: `${nextColumn}px`, rowGap: `${nextRow}px` })
    setHud(`${nextColumn} / ${nextRow}`)
  }

  return { hud, startTrack, startGap, onTrackMove, onGapMove, endDrag }
}
