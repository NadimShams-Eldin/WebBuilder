import type { NodeType } from '../editor/types.ts'

const BADGE_GROUP: Record<string, string> = {
  layout: 'blue',
  content: 'violet',
  media: 'emerald',
  form: 'amber',
}

const BADGE_COLOR: Record<string, string> = {
  blue: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
  violet: 'bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300',
  emerald: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
  amber: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
}

/** The short label and colour chip that identifies a node type in the tree. */
export function typeBadge(type: NodeType): { label: string; className: string } {
  const group = BADGE_GROUP[type] ?? 'content'
  return {
    label: type.slice(0, 1).toUpperCase(),
    className: BADGE_COLOR[group] ?? BADGE_COLOR.violet,
  }
}

/** Whether a node's own label matches the current search query. */
export function matchesQuery(
  node: { type: NodeType; name?: string },
  label: string,
  query: string,
): boolean {
  const needle = query.trim().toLowerCase()
  if (!needle) return true
  return label.toLowerCase().includes(needle) || node.type.includes(needle)
}
