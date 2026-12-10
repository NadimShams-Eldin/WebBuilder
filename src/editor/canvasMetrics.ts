import { boxModelFromRect, readBoxSides, type BoxModel } from './boxModel.ts'
import { gridOverlayLines, measureSegments, type MeasureSegment } from './canvasGuides.ts'

export type OverlayRect = { top: number; left: number; width: number; height: number }

export type GridLines = { vertical: number[]; horizontal: number[] }

/** The computed styles the selection pass asks the bridge for: the display
 *  mode, the twelve box-model sides and the grid template and gaps. */
export const MEASURE_STYLE_PROPS = [
  'display',
  'marginTop',
  'marginRight',
  'marginBottom',
  'marginLeft',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'borderTopWidth',
  'borderRightWidth',
  'borderBottomWidth',
  'borderLeftWidth',
  'gridTemplateColumns',
  'gridTemplateRows',
  'columnGap',
  'rowGap',
]

const ZERO_BOX_SIDES = {
  margin: { top: 0, right: 0, bottom: 0, left: 0 },
  padding: { top: 0, right: 0, bottom: 0, left: 0 },
  border: { top: 0, right: 0, bottom: 0, left: 0 },
}

/** Reads a css length as a number, treating anything unparseable as 0. */
export function parseCssGap(value: string): number {
  const parsed = Number.parseFloat(value)
  return Number.isFinite(parsed) ? parsed : 0
}

/** Picks the twelve box-model sides out of a measured style map. */
export function readBoxSidesFrom(
  styles: Record<string, string>,
): Parameters<typeof readBoxSides>[0] {
  const pick = (prop: string) => styles[prop] ?? ''
  return {
    marginTop: pick('marginTop'),
    marginRight: pick('marginRight'),
    marginBottom: pick('marginBottom'),
    marginLeft: pick('marginLeft'),
    paddingTop: pick('paddingTop'),
    paddingRight: pick('paddingRight'),
    paddingBottom: pick('paddingBottom'),
    paddingLeft: pick('paddingLeft'),
    borderTopWidth: pick('borderTopWidth'),
    borderRightWidth: pick('borderRightWidth'),
    borderBottomWidth: pick('borderBottomWidth'),
    borderLeftWidth: pick('borderLeftWidth'),
  }
}

/** The box model for a measured rect, falling back to zero sides when the
 *  browser reports something readBoxSides cannot parse. */
export function boxModelFrom(rect: OverlayRect, styles: Record<string, string>): BoxModel {
  try {
    return boxModelFromRect(rect, readBoxSides(readBoxSidesFrom(styles)))
  } catch {
    return boxModelFromRect(rect, ZERO_BOX_SIDES)
  }
}

/** Guide lines for a measured rect, or null when it is not a grid at all. */
export function gridLinesFrom(rect: OverlayRect, styles: Record<string, string>): GridLines | null {
  if (styles.display !== 'grid' && styles.display !== 'inline-grid') return null
  const lines = gridOverlayLines(
    rect,
    styles.gridTemplateColumns ?? '',
    styles.gridTemplateRows ?? '',
    parseCssGap(styles.columnGap ?? '0'),
    parseCssGap(styles.rowGap ?? '0'),
  )
  if (lines.vertical.length === 0 && lines.horizontal.length === 0) return null
  return lines
}

/** Which overlays one measurement pass justifies, plus the alt-drag readout
 *  between the selection and the hovered node. Pure so the rules can be
 *  checked without a canvas. */
export function canvasOverlayFlags({
  preview,
  dropBox,
  gridOverlay,
  altDown,
  hoverRect,
  selectedId,
  hoveredId,
  overlay,
}: {
  preview: boolean
  dropBox: unknown
  gridOverlay: boolean
  altDown: boolean
  hoverRect: OverlayRect | null
  selectedId: string | null
  hoveredId: string | null
  overlay: OverlayRect | null
}): { showGuides: boolean; showGridLines: boolean; measures: MeasureSegment[] } {
  const showGuides = !preview && !dropBox
  const showGridLines = showGuides && gridOverlay
  const measureTarget =
    showGridLines && altDown && hoverRect && selectedId && hoveredId !== selectedId
      ? hoverRect
      : null
  const measures = overlay && measureTarget ? measureSegments(overlay, measureTarget) : []
  return { showGuides, showGridLines, measures }
}
