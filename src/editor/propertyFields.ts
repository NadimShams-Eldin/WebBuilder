/** The field shapes the inspector panels render.

 *  They live here, not under src/components/, because src/editor logic
 *  (styleInspector.ts) consumes them and .ai/rules/project.md forbids editor
 *  modules importing from components. src/components/propertyFields.ts
 *  re-exports them so the panels keep one import site.
 */

export type FieldKind = 'text' | 'textarea' | 'number' | 'select' | 'checkbox' | 'color'

export type PropField = {
  key: string
  labelKey: string
  kind: FieldKind
  optionKeys?: Array<{ value: string; labelKey?: string; label?: string }>
  /** The numeric bounds, for the number fields that have them. */
  min?: number
  max?: number
  step?: number
}

export type StyleField = {
  prop: string
  labelKey: string
  kind: FieldKind
  optionKeys?: Array<{ value: string; labelKey?: string }>
  unit?: boolean
  quick?: string[]
  /** The design scale this field's values come from, when it has one. */
  tokenKind?: import('./designTokens.ts').DesignKind
}
