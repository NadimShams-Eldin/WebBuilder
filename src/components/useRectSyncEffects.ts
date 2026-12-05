import { useEffect } from 'react'
import type { RectSyncs } from './canvasRectSyncs'

/**
 * Wires the five measurement passes to the events that invalidate them, and
 * Alt to the readout modifier.
 *
 * Kept apart from useCanvasRects so the hook that owns the rectangle state
 * stays small: a document reload stales every rectangle, zoom and device change
 * the frame's box, and Alt drives the measurement readout. The pass identities
 * and the dependency arrays are exactly the ones useCanvasRects used to declare
 * inline, so re-measure behaviour is unchanged.
 */
export function useRectSyncEffects({
  frameEl,
  srcDoc,
  zoom,
  device,
  setAltDown,
  syncAll,
  syncSelection,
  syncHover,
  syncEmpty,
  syncDrop,
}: RectSyncs & {
  frameEl: HTMLIFrameElement | null
  srcDoc: string
  zoom: number
  device: 'desktop' | 'tablet' | 'phone'
  setAltDown: (alt: boolean) => void
}): void {
  // the document reloaded: every rectangle is stale, so measure everything again
  useEffect(() => {
    const iframe = frameEl
    if (!iframe) return
    const onLoad = () => {
      syncAll()
      requestAnimationFrame(syncAll)
    }
    iframe.addEventListener('load', onLoad)
    onLoad()
    return () => iframe.removeEventListener('load', onLoad)
  }, [frameEl, srcDoc, syncAll])

  // zoom and device change the frame's box, so re-measure on the next tick
  useEffect(() => {
    void Promise.resolve().then(() => syncSelection())
  }, [syncSelection, zoom, device])

  useEffect(() => {
    void Promise.resolve().then(() => syncHover())
  }, [syncHover, zoom, device])

  useEffect(() => {
    void Promise.resolve().then(() => syncEmpty())
  }, [syncEmpty, zoom, device])

  useEffect(() => {
    void Promise.resolve().then(() => syncDrop())
  }, [syncDrop, zoom, device])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => setAltDown(event.altKey)
    const onBlur = () => setAltDown(false)
    window.addEventListener('keydown', onKey)
    window.addEventListener('keyup', onKey)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('keyup', onKey)
      window.removeEventListener('blur', onBlur)
    }
  }, [setAltDown])
}
