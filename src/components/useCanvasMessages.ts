import { useEffect } from 'react'
import { resolveCanvasFrameRole, type CanvasFrameRole } from './canvasFrameRole.ts'
import type { CanvasMessage } from './useCanvasMeasurement'

/**
 * Listens for what the canvas document posts back: selection, hover, context
 * menu, navigation and the alt modifier. Messages are ignored unless they come
 * from this canvas's own window.
 */
export function useCanvasMessages({
  iframeRef,
  previewRef,
  preview,
  zoom,
  pageRootId,
  onSelect,
  onHover,
  onNavigate,
  onContextMenu,
  onModifier,
}: {
  iframeRef: React.RefObject<HTMLIFrameElement | null>
  previewRef: React.RefObject<HTMLIFrameElement | null>
  preview: boolean
  zoom: number
  pageRootId: string | undefined
  onSelect: (id: string | null) => void
  onHover: (id: string | null) => void
  onNavigate: (pageId: string) => void
  onContextMenu: (id: string | null, x: number, y: number) => void
  onModifier: (alt: boolean) => void
}) {
  useEffect(() => {
    const onMessage = (event: MessageEvent<CanvasMessage>) => {
      const role = resolveCanvasFrameRole(
        event.source,
        iframeRef.current?.contentWindow ?? null,
        previewRef.current?.contentWindow ?? null,
        preview,
      )
      if (!role) return
      if (event.data?.source !== 'qitma-canvas') return
      if (event.data.type === 'navigate' && event.data.pageId) {
        const expectedRole: CanvasFrameRole = preview ? 'preview' : 'editor'
        if (role !== expectedRole) return
        onNavigate(event.data.pageId)
        return
      }
      if (preview) return
      if (event.data.type === 'modifier') {
        onModifier(Boolean(event.data.alt))
        return
      }
      if (event.data.type === 'contextmenu') {
        const frame = iframeRef.current
        if (!frame) return
        const bounds = frame.getBoundingClientRect()
        onContextMenu(
          event.data.id ?? pageRootId ?? null,
          bounds.left + (event.data.x ?? 0) * zoom,
          bounds.top + (event.data.y ?? 0) * zoom,
        )
        return
      }
      if (event.data.type === 'hover') {
        onHover(event.data.id ?? null)
        return
      }
      if (event.data.type !== 'select') return
      onSelect(event.data.id ?? null)
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [
    preview,
    zoom,
    pageRootId,
    iframeRef,
    previewRef,
    onSelect,
    onHover,
    onNavigate,
    onContextMenu,
    onModifier,
  ])
}
