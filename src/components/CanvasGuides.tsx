import {
  gridOverlayLines,
  parseCssLength,
  parseTrackSizes,
  addTrackTemplate,
  removeTrackTemplate,
} from '../editor/canvasGuides.ts'
import type { Node, NodeStyle } from '../editor/types.ts'
import { FlexGuides } from './FlexGuides.tsx'
import { GridGuides } from './GridGuides.tsx'
import { useGuideDrag } from './useGuideDrag.ts'

export type GuideRect = { top: number; left: number; width: number; height: number }

/** Reads the container's current layout values and hands them to the matching
 *  overlay. Grid and flex each have their own component so the gesture logic
 *  lives in useGuideDrag and this file only translates data. */
export function CanvasGuides({
  styles,
  node,
  rect,
  zoom,
  rtl,
  onPreview,
  onPreviewClear,
  onCommit,
}: {
  styles: Record<string, string>
  node: Node
  rect: GuideRect
  zoom: number
  rtl: boolean
  onPreview: (style: Record<string, string>) => void
  onPreviewClear: () => void
  onCommit: (style: NodeStyle) => void
}) {
  const display = String(styles.display ?? node.style.display ?? '')
  const columnTemplate =
    styles.gridTemplateColumns && styles.gridTemplateColumns !== 'none'
      ? styles.gridTemplateColumns
      : ''
  const rowTemplate =
    styles.gridTemplateRows && styles.gridTemplateRows !== 'none' ? styles.gridTemplateRows : ''
  const columnGap = parseCssLength(
    String(styles.columnGap ?? node.style.columnGap ?? node.style.gap ?? '0'),
  )
  const rowGap = parseCssLength(String(styles.rowGap ?? node.style.rowGap ?? node.style.gap ?? '0'))

  const mode = display.includes('grid') ? 'grid' : display.includes('flex') ? 'flex' : null
  const columnSizes = parseTrackSizes(columnTemplate)
  const rowSizes = parseTrackSizes(rowTemplate)
  const lines = gridOverlayLines(rect, columnTemplate, rowTemplate, columnGap, rowGap, rtl)

  // The gesture hook must run before any early return so hook order is stable.
  const drag = useGuideDrag({
    zoom,
    rtl,
    columnSizes,
    rowSizes,
    columnGap,
    rowGap,
    onPreview,
    onPreviewClear,
    onCommit,
  })

  if (!mode) return null

  const trackSource = (declared: string, fallback: string) => String(declared || '') || fallback

  const addColumn = () => {
    const source = trackSource(String(node.style.gridTemplateColumns ?? ''), columnTemplate)
    onCommit({ gridTemplateColumns: addTrackTemplate(source, '1fr') })
  }
  const removeColumn = () => {
    const source = trackSource(String(node.style.gridTemplateColumns ?? ''), columnTemplate)
    const next = removeTrackTemplate(source)
    if (next) onCommit({ gridTemplateColumns: next })
  }
  const addRow = () => {
    const source = trackSource(String(node.style.gridTemplateRows ?? ''), rowTemplate)
    onCommit({ gridTemplateRows: addTrackTemplate(source, 'auto') })
  }
  const removeRow = () => {
    const declared = String(node.style.gridTemplateRows ?? '')
    const source = declared || (rowSizes.length ? rowTemplate : '')
    const next = removeTrackTemplate(source)
    if (next) {
      onCommit({ gridTemplateRows: next })
      return
    }
    if (declared) onCommit({ gridTemplateRows: undefined })
  }

  return (
    <div
      className="pointer-events-none absolute"
      style={{ top: rect.top, left: rect.left, width: rect.width, height: rect.height }}
      data-guide="interactive"
    >
      {mode === 'grid' ? (
        <GridGuides
          rect={rect}
          rtl={rtl}
          columnSizes={columnSizes}
          rowSizes={rowSizes}
          lines={lines}
          columnGap={columnGap}
          rowGap={rowGap}
          drag={drag}
          onPreview={onPreview}
          onAddColumn={addColumn}
          onRemoveColumn={removeColumn}
          onAddRow={addRow}
          onRemoveRow={removeRow}
        />
      ) : (
        <FlexGuides
          node={node}
          rect={rect}
          rtl={rtl}
          columnGap={columnGap}
          rowGap={rowGap}
          drag={drag}
          onPreview={onPreview}
          onCommit={onCommit}
        />
      )}
    </div>
  )
}
