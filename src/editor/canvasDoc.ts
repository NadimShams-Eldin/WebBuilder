/** How long typing must be quiet before the canvas document is rebuilt.
 *  Rebuilding rewrites the iframe srcdoc, which reloads the whole document:
 *  measured at 32ms for a one-node page and 47ms for an eighty-node page, per
 *  keystroke, because the store replaces the project on every character. The
 *  window has to outlast a normal typing pause (~150ms between keys), or the
 *  reload lands on a keystroke and eats the frame. */
export const CANVAS_DOC_DEBOUNCE_MS = 800

/** When the previous edit is older than the debounce, the canvas may rebuild. */
export function shouldRebuildCanvas(now: number, lastEditAt: number): boolean {
  if (!Number.isFinite(lastEditAt)) return true
  if (lastEditAt <= 0) return true
  return now - lastEditAt >= CANVAS_DOC_DEBOUNCE_MS
}

/** How much of the debounce window is still ahead of us, clamped to >= 0. */
export function remainingCanvasDebounce(now: number, lastEditAt: number): number {
  if (lastEditAt <= 0) return 0
  return Math.max(0, CANVAS_DOC_DEBOUNCE_MS - (now - lastEditAt))
}
