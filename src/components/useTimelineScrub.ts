import { useEffect } from 'react'
import { selectActivePage, useEditorStore } from '../editor/store.ts'
import {
  buildClearScrubRequest,
  buildScrubRequest,
  toCssProperty,
} from '../editor/measureBridge.ts'
import { collectTimelineTracks, scrubInlineStyle } from '../editor/timeline.ts'

/** Poses the timeline tracks inside the canvas document.
 *
 *  The canvas runs sandboxed without allow-same-origin, so the parent cannot
 *  reach its DOM: the poses are posted over the measure bridge (the same
 *  channel the drop hit-test uses), and the canvas applies them inline. Every
 *  change of playhead or open state re-posts the whole pose, and closing the
 *  timeline asks the canvas to drop it. */
export function useTimelineScrub(iframe: HTMLIFrameElement | null) {
  const open = useEditorStore((s) => s.timelineOpen)
  const playhead = useEditorStore((s) => s.playhead)
  const page = useEditorStore(selectActivePage)
  const workspace = useEditorStore((s) => s.workspace)

  useEffect(() => {
    if (!iframe) return

    const post = (message: unknown) => {
      iframe.contentWindow?.postMessage(message, '*')
    }

    const apply = () => {
      if (!page) return
      const active = open && workspace !== 'preview'
      if (!active) {
        post(buildClearScrubRequest())
        return
      }
      const nodes = collectTimelineTracks(page.root).map((track) => {
        const pose = scrubInlineStyle(track.animation, playhead)
        // the canvas applies with setProperty, which speaks kebab-case
        const style: Record<string, string> = {}
        for (const [key, value] of Object.entries(pose)) style[toCssProperty(key)] = value
        return { nodeId: track.id, style }
      })
      post(buildScrubRequest(nodes))
    }

    apply()
    iframe.addEventListener('load', apply)
    return () => {
      iframe.removeEventListener('load', apply)
      post(buildClearScrubRequest())
    }
  }, [iframe, open, playhead, page, workspace])
}
