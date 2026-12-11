import { useCallback, useEffect, useRef, useState } from 'react'
import { registerCanvasIframe, registerMeasureClient } from '../editor/dnd.ts'
import { createMeasureClient, type MeasuredNode } from '../editor/measureBridge.ts'

type MeasureClient = ReturnType<typeof createMeasureClient>

export type MeasureClientHandle = {
  /** The iframe element, or null before the first render. */
  frameEl: HTMLIFrameElement | null
  /** The iframe ref, attached by the canvas in JSX. */
  iframeRef: React.RefObject<HTMLIFrameElement | null>
  /** Runs a function with the client when one exists. */
  withMeasure: (run: (client: MeasureClient) => void) => void
  /** Posts a message into the canvas document. */
  postToFrame: (message: unknown) => void
  /** True while a dnd drag is in progress. */
  dragging: boolean
}

/**
 * Owns the postMessage bridge to the canvas document.
 *
 * The iframe is sandboxed without allow-same-origin, so the parent cannot touch
 * its DOM: everything the canvas knows about the page comes through this
 * client, and the client must not outlive the document it talks to.
 */
export function useMeasureClient(dragging: boolean): MeasureClientHandle {
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const [frameEl, setFrameEl] = useState<HTMLIFrameElement | null>(null)
  const measureRef = useRef<MeasureClient | null>(null)

  useEffect(() => {
    const frame = iframeRef.current
    setFrameEl(frame)
    registerCanvasIframe(frame)
    measureRef.current = createMeasureClient((message) => {
      iframeRef.current?.contentWindow?.postMessage(message, '*')
    })
    // the drop resolver reaches the same client through the module registry
    registerMeasureClient(measureRef.current)
    return () => {
      registerCanvasIframe(null)
      registerMeasureClient(null)
      measureRef.current = null
    }
  }, [])

  const withMeasure = useCallback((run: (client: MeasureClient) => void) => {
    const client = measureRef.current
    if (client) run(client)
  }, [])

  const postToFrame = useCallback(
    (message: unknown) => {
      frameEl?.contentWindow?.postMessage(message, '*')
    },
    [frameEl],
  )

  return { frameEl, iframeRef, withMeasure, postToFrame, dragging }
}

export type { MeasuredNode }
