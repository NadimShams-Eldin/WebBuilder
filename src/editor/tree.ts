import { createId, createNode, isContainerType } from './createNode.ts'
import { pruneInteractions } from './interactions.ts'
import { resolvePage } from './pages.ts'
import type {
  Node,
  NodeAnimation,
  NodeInteraction,
  NodeProps,
  NodeStyle,
  NodeType,
  Page,
  Project,
} from './types.ts'

export function findNode(node: Node, id: string): Node | null {
  if (node.id === id) return node
  for (const child of node.children) {
    const found = findNode(child, id)
    if (found) return found
  }
  return null
}

export function findParent(node: Node, id: string): Node | null {
  for (const child of node.children) {
    if (child.id === id) return node
    const found = findParent(child, id)
    if (found) return found
  }
  return null
}

export function getAncestorIds(root: Node, id: string): string[] {
  const path: string[] = []

  const walk = (node: Node, acc: string[]): boolean => {
    if (node.id === id) {
      path.push(...acc)
      return true
    }
    for (const child of node.children) {
      if (walk(child, [...acc, node.id])) return true
    }
    return false
  }

  walk(root, [])
  return path
}

export function getPathNodes(root: Node, id: string): Node[] {
  const path: Node[] = []

  const walk = (node: Node, acc: Node[]): boolean => {
    const next = [...acc, node]
    if (node.id === id) {
      path.push(...next)
      return true
    }
    for (const child of node.children) {
      if (walk(child, next)) return true
    }
    return false
  }

  walk(root, [])
  return path
}

export type InsertTarget = {
  parentId: string
  index: number
  parent: Node
}

export function resolveInsertTarget(root: Node, selectedId: string | null): InsertTarget | null {
  if (!selectedId || selectedId === root.id) {
    if (!isContainerType(root.type)) return null
    return { parentId: root.id, index: root.children.length, parent: root }
  }

  const selected = findNode(root, selectedId)
  if (!selected) return null

  if (isContainerType(selected.type)) {
    return { parentId: selected.id, index: selected.children.length, parent: selected }
  }

  const parent = findParent(root, selected.id)
  if (!parent || !isContainerType(parent.type)) return null
  const index = parent.children.findIndex((child) => child.id === selected.id)
  return { parentId: parent.id, index: index + 1, parent }
}

export function insertChild(root: Node, parentId: string, child: Node, index: number): Node | null {
  let inserted = false

  const walk = (node: Node): Node => {
    if (node.id === parentId) {
      if (!isContainerType(node.type)) return node
      inserted = true
      const children = [...node.children]
      const at = Math.max(0, Math.min(index, children.length))
      children.splice(at, 0, child)
      return { ...node, children }
    }
    let changed = false
    const children = node.children.map((item) => {
      const next = walk(item)
      if (next !== item) changed = true
      return next
    })
    return changed ? { ...node, children } : node
  }

  const next = walk(root)
  return inserted ? next : null
}

export function addNodeToPage(
  page: Page,
  selectedId: string | null,
  type: NodeType,
): { page: Page; node: Node } | null {
  const target = resolveInsertTarget(page.root, selectedId)
  if (!target) return null
  const node = createNode(type)
  const root = insertChild(page.root, target.parentId, node, target.index)
  if (!root) return null
  return { page: { ...page, root }, node }
}

export type NodePatch = {
  name?: string
  props?: NodeProps
  style?: NodeStyle
  animation?: NodeAnimation | null
  interactions?: NodeInteraction[]
  tokens?: Record<string, string>
}

export function updateNode(root: Node, id: string, patch: NodePatch): Node | null {
  let found = false

  const walk = (node: Node): Node => {
    if (node.id === id) {
      found = true
      return {
        ...node,
        name: patch.name ?? node.name,
        props: patch.props ? { ...node.props, ...patch.props } : node.props,
        style: patch.style ? { ...node.style, ...patch.style } : node.style,
        animation: patch.animation !== undefined ? patch.animation : node.animation,
        interactions: patch.interactions !== undefined ? patch.interactions : node.interactions,
        tokens: patch.tokens !== undefined ? patch.tokens : node.tokens,
      }
    }
    let changed = false
    const children = node.children.map((item) => {
      const next = walk(item)
      if (next !== item) changed = true
      return next
    })
    return changed ? { ...node, children } : node
  }

  const next = walk(root)
  return found ? next : null
}

export function updateNodeInProject(
  project: Project,
  id: string,
  patch: NodePatch,
  pageId?: string | null,
): Project | null {
  const page = resolvePage(project, pageId)
  if (!page) return null
  const root = updateNode(page.root, id, patch)
  if (!root) return null
  return patchPageRoot(project, page.id, root)
}

export function addNodeToProject(
  project: Project,
  selectedId: string | null,
  type: NodeType,
  pageId?: string | null,
): { project: Project; node: Node } | null {
  const page = resolvePage(project, pageId)
  if (!page) return null
  const result = addNodeToPage(page, selectedId, type)
  if (!result) return null
  return {
    project: patchPageRoot(project, page.id, result.page.root),
    node: result.node,
  }
}

export type DropPlacement = 'before' | 'after' | 'inside'

export type DropIntent = {
  targetId: string
  placement: DropPlacement
  axis?: 'vertical' | 'horizontal'
  rtl?: boolean
}

export function isAncestorOf(root: Node, ancestorId: string, nodeId: string): boolean {
  return getAncestorIds(root, nodeId).includes(ancestorId)
}

export function canDrop(root: Node, intent: DropIntent, draggedId?: string | null): boolean {
  const target = findNode(root, intent.targetId)
  if (!target) return false

  if (draggedId) {
    if (draggedId === intent.targetId) return false
    if (isAncestorOf(root, draggedId, intent.targetId)) return false
  }

  if (intent.placement === 'inside') {
    return isContainerType(target.type)
  }

  if (target.id === root.id) return false
  const parent = findParent(root, target.id)
  return Boolean(parent && isContainerType(parent.type))
}

export function resolveDropInsert(root: Node, intent: DropIntent): InsertTarget | null {
  if (!canDrop(root, intent)) return null
  const target = findNode(root, intent.targetId)
  if (!target) return null

  if (intent.placement === 'inside') {
    return { parentId: target.id, index: target.children.length, parent: target }
  }

  const parent = findParent(root, target.id)
  if (!parent) return null
  const index = parent.children.findIndex((child) => child.id === target.id)
  if (index < 0) return null
  return {
    parentId: parent.id,
    index: intent.placement === 'before' ? index : index + 1,
    parent,
  }
}

export function insertAtDrop(root: Node, child: Node, intent: DropIntent): Node | null {
  const target = resolveDropInsert(root, intent)
  if (!target) return null
  return insertChild(root, target.parentId, child, target.index)
}

function cloneInteractions(
  list: NodeInteraction[] | undefined,
  idMap: Map<string, string>,
): NodeInteraction[] {
  return (list ?? []).map((item) => ({
    ...item,
    id: createId('ix'),
    targetId: idMap.get(item.targetId) ?? item.targetId,
  }))
}

function cloneNodeRaw(node: Node, idMap: Map<string, string>): Node {
  const id = createId()
  idMap.set(node.id, id)
  const props: NodeProps = { ...node.props }
  if (Array.isArray(node.props.items)) props.items = [...node.props.items]
  if (Array.isArray(node.props.options)) props.options = [...node.props.options]
  const children = node.children.map((child) => cloneNodeRaw(child, idMap))
  return {
    ...node,
    id,
    props,
    style: { ...node.style },
    animation: node.animation
      ? { ...node.animation, keyframes: node.animation.keyframes?.map((frame) => ({ ...frame })) }
      : null,
    interactions: node.interactions ?? [],
    componentId: node.componentId,
    originId: node.originId,
    children,
  }
}

function remapClonedInteractions(node: Node, idMap: Map<string, string>): Node {
  return {
    ...node,
    interactions: cloneInteractions(node.interactions, idMap),
    children: node.children.map((child) => remapClonedInteractions(child, idMap)),
  }
}

export function cloneNode(node: Node): Node {
  const idMap = new Map<string, string>()
  return remapClonedInteractions(cloneNodeRaw(node, idMap), idMap)
}

export function duplicateNode(root: Node, id: string): { root: Node; node: Node } | null {
  if (root.id === id) return null
  const parent = findParent(root, id)
  const source = findNode(root, id)
  if (!parent || !source) return null
  const copy = cloneNode(source)
  const index = parent.children.findIndex((child) => child.id === id)
  const next = insertChild(root, parent.id, copy, index + 1)
  if (!next) return null
  return { root: next, node: copy }
}

export function duplicateNodeInProject(
  project: Project,
  nodeId: string,
  pageId?: string | null,
): { project: Project; node: Node } | null {
  const page = resolvePage(project, pageId)
  if (!page) return null
  const result = duplicateNode(page.root, nodeId)
  if (!result) return null
  return { project: patchActivePage(project, result.root, page.id), node: result.node }
}

export function wrapNode(
  root: Node,
  id: string,
  type: NodeType,
): { root: Node; wrapper: Node } | null {
  if (root.id === id) return null
  const source = findNode(root, id)
  if (!source || !isContainerType(type)) return null

  const wrapper = createNode(type)
  wrapper.children = [source]
  let wrapped = false

  const walk = (node: Node): Node => {
    if (node.id === id && !wrapped) {
      wrapped = true
      return wrapper
    }
    let changed = false
    const children = node.children.map((item) => {
      const next = walk(item)
      if (next !== item) changed = true
      return next
    })
    return changed ? { ...node, children } : node
  }

  const next = walk(root)
  if (!wrapped) return null
  return { root: next, wrapper }
}

export function wrapNodeInProject(
  project: Project,
  nodeId: string,
  type: NodeType,
  pageId?: string | null,
): { project: Project; wrapper: Node } | null {
  const page = resolvePage(project, pageId)
  if (!page) return null
  const result = wrapNode(page.root, nodeId, type)
  if (!result) return null
  return { project: patchActivePage(project, result.root, page.id), wrapper: result.wrapper }
}

export function removeNode(root: Node, id: string): { root: Node; node: Node } | null {
  if (root.id === id) return null
  const node = findNode(root, id)
  if (!node) return null

  const walk = (current: Node): Node => {
    if (current.children.some((child) => child.id === id)) {
      return { ...current, children: current.children.filter((child) => child.id !== id) }
    }
    let changed = false
    const children = current.children.map((item) => {
      const next = walk(item)
      if (next !== item) changed = true
      return next
    })
    return changed ? { ...current, children } : current
  }

  return { root: pruneInteractions(walk(root)), node }
}

export function moveNode(root: Node, nodeId: string, intent: DropIntent): Node | null {
  if (!canDrop(root, intent, nodeId)) return null
  const extracted = removeNode(root, nodeId)
  if (!extracted) return null
  const target = resolveDropInsert(extracted.root, intent)
  if (!target) return null
  return insertChild(extracted.root, target.parentId, extracted.node, target.index)
}

function patchPageRoot(project: Project, pageId: string, root: Node): Project {
  return {
    ...project,
    pages: project.pages.map((item) => (item.id === pageId ? { ...item, root } : item)),
  }
}

function patchActivePage(project: Project, root: Node, pageId?: string | null): Project {
  const page = resolvePage(project, pageId)
  if (!page) return project
  return patchPageRoot(project, page.id, root)
}

export function insertAtDropInProject(
  project: Project,
  type: NodeType,
  intent: DropIntent,
  pageId?: string | null,
): { project: Project; node: Node } | null {
  const page = resolvePage(project, pageId)
  if (!page) return null
  const node = createNode(type)
  const root = insertAtDrop(page.root, node, intent)
  if (!root) return null
  return { project: patchActivePage(project, root, page.id), node }
}

export function moveNodeInProject(
  project: Project,
  nodeId: string,
  intent: DropIntent,
  pageId?: string | null,
): Project | null {
  const page = resolvePage(project, pageId)
  if (!page) return null
  const root = moveNode(page.root, nodeId, intent)
  if (!root) return null
  return patchActivePage(project, root, page.id)
}

/** Moves several nodes with one intent: deepest first, all-or-nothing. */
export function moveNodesInProject(
  project: Project,
  ids: string[],
  intent: DropIntent,
  pageId?: string | null,
): Project | null {
  const page = resolvePage(project, pageId)
  if (!page || ids.length === 0) return null
  const ordered = [...ids].sort(
    (a, b) => getAncestorIds(page.root, b).length - getAncestorIds(page.root, a).length,
  )
  for (const id of ordered) {
    if (!canDrop(page.root, intent, id)) return null
  }
  let next = project
  for (const id of ordered) {
    const moved = moveNodeInProject(next, id, intent, page.id)
    if (!moved) return null
    next = moved
  }
  return next
}

export function removeNodeInProject(
  project: Project,
  nodeId: string,
  pageId?: string | null,
): { project: Project; parentId: string | null } | null {
  const page = resolvePage(project, pageId)
  if (!page) return null
  if (page.root.id === nodeId) return null
  const parent = findParent(page.root, nodeId)
  const extracted = removeNode(page.root, nodeId)
  if (!extracted) return null
  return {
    project: patchActivePage(project, extracted.root, page.id),
    parentId: parent?.id ?? null,
  }
}

export function clearPageInProject(project: Project, pageId?: string | null): Project | null {
  const page = resolvePage(project, pageId)
  if (!page) return null
  if (page.root.children.length === 0) return project
  return patchActivePage(project, { ...page.root, children: [] }, page.id)
}
