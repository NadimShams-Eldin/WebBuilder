import { useEffect, useMemo, useRef, useState } from 'react'
import { CANVAS_DOC_DEBOUNCE_MS, shouldRebuildCanvas } from '../editor/canvasDoc.ts'
import { renderPageHtml } from '../editor/render.ts'
import { getActivePage } from '../editor/store.ts'
import type { Project } from '../editor/types.ts'

/**
 * Returns the project the canvas document should be built from, lagging the
 * live project by the debounce window. Typing updates the store and the
 * properties panel instantly; the canvas document only rebuilds once the user
 * stops typing, instead of reloading the iframe on every character.
 *
 * The first edit after a quiet moment applies at once (leading edge) and later
 * ones wait for the window to close (trailing edge).
 */
export function useCanvasDocument<T>(project: T): T {
  const [deferred, setDeferred] = useState(project)
  const lastRenderedAt = useRef(0)

  useEffect(() => {
    const now = Date.now()
    if (shouldRebuildCanvas(now, lastRenderedAt.current)) {
      lastRenderedAt.current = now
      setDeferred(project)
      return
    }
    const wait = Math.max(0, CANVAS_DOC_DEBOUNCE_MS - (now - lastRenderedAt.current))
    const timer = setTimeout(() => {
      lastRenderedAt.current = Date.now()
      setDeferred(project)
    }, wait)
    return () => {
      clearTimeout(timer)
    }
  }, [project])

  return deferred
}

/** The canvas document's HTML: built from the debounced project so typing
 *  never reloads the iframe mid-burst, and rendered in the mode the workspace
 *  is in (editor chrome or clean preview). */
export function useCanvasSrcDoc(
  project: Project,
  activePageId: string | null,
  preview: boolean,
): string {
  const docProject = useCanvasDocument(project)
  const docPage = getActivePage(docProject, activePageId)
  return useMemo(
    () =>
      docPage
        ? renderPageHtml(docProject, docPage.root, preview ? 'preview' : 'editor', docPage)
        : '',
    [docProject, docPage, preview],
  )
}
