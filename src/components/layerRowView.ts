import type { Node } from '../editor/types.ts'

/** How a row reads at a glance: its label, tone, and whether it is open. */
export type RowView = {
  hasChildren: boolean
  open: boolean
  isCollapsed: boolean
  primary: boolean
  multi: boolean
  label: string
  rowClass: string
}

const ROW_CLASS = {
  primary:
    'relative flex items-center gap-1 rounded-md bg-blue-50 text-blue-800 dark:bg-blue-950 dark:text-blue-200',
  multi:
    'relative flex items-center gap-1 rounded-md bg-blue-100/70 text-blue-800 dark:bg-blue-900/60 dark:text-blue-100',
  plain:
    'relative flex items-center gap-1 rounded-md hover:bg-neutral-50 dark:hover:bg-neutral-800',
}

/** Derives the visible state of a row. Pure so the tone and the open/closed
 *  rules can be checked without rendering the tree. */
export function rowView({
  node,
  selectedId,
  multiIds,
  collapsed,
  visibleIds,
  searching,
  labelOf,
}: {
  node: Node
  selectedId: string | null
  multiIds: Set<string>
  collapsed: Set<string>
  visibleIds: Set<string> | null
  searching: boolean
  labelOf: (node: Node) => string
}): RowView {
  const hasChildren = node.children.length > 0
  const shown =
    visibleIds === null
      ? node.children.length
      : node.children.filter((c) => visibleIds.has(c.id)).length
  const isCollapsed = collapsed.has(node.id)
  const primary = selectedId === node.id
  return {
    hasChildren,
    open: searching ? shown > 0 : !isCollapsed,
    isCollapsed,
    primary,
    multi: !primary && multiIds.has(node.id),
    label: labelOf(node),
    rowClass: primary
      ? ROW_CLASS.primary
      : multiIds.has(node.id) && !primary
        ? ROW_CLASS.multi
        : ROW_CLASS.plain,
  }
}
