import type { Node } from './types.ts'

export function matchingIdsWithAncestors(root: Node, match: (node: Node) => boolean): Set<string> {
  const visible = new Set<string>()

  const walk = (node: Node, ancestors: string[]) => {
    if (match(node)) {
      visible.add(node.id)
      for (const id of ancestors) visible.add(id)
    }
    for (const child of node.children) walk(child, [...ancestors, node.id])
  }

  walk(root, [])
  return visible
}

export function flattenVisible(
  root: Node,
  isOpen: (node: Node) => boolean,
  visible: Set<string> | null,
): Node[] {
  const out: Node[] = []

  const walk = (node: Node) => {
    if (visible && !visible.has(node.id)) return
    out.push(node)
    if (isOpen(node)) node.children.forEach(walk)
  }

  walk(root)
  return out
}

/** Numbers the nodes whose names repeat, in tree order — the tree shows the
 *  number on the row so same-named blocks ("زر", "زر", "زر") stay
 *  distinguishable. Unique names get no entry; a shared name numbers all of
 *  its occurrences starting at 1. */
export function duplicateOrdinals(root: Node): Map<string, number> {
  const counts = new Map<string, number>()
  const walkCount = (node: Node) => {
    counts.set(node.name, (counts.get(node.name) ?? 0) + 1)
    for (const child of node.children) walkCount(child)
  }
  walkCount(root)
  const seen = new Map<string, number>()
  const ordinals = new Map<string, number>()
  const walkAssign = (node: Node) => {
    if ((counts.get(node.name) ?? 0) > 1) {
      const next = (seen.get(node.name) ?? 0) + 1
      seen.set(node.name, next)
      ordinals.set(node.id, next)
    }
    for (const child of node.children) walkAssign(child)
  }
  walkAssign(root)
  return ordinals
}

export function rangeSelection(flat: Node[], fromId: string, toId: string): string[] {
  const from = flat.findIndex((node) => node.id === fromId)
  const to = flat.findIndex((node) => node.id === toId)
  if (from === -1 || to === -1) return []
  const [start, end] = from < to ? [from, to] : [to, from]
  return flat.slice(start, end + 1).map((node) => node.id)
}
