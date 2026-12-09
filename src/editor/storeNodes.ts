import { translate } from './i18n.ts'
import { updateComponentInstances } from './components.ts'
import { resolvePage } from './pages.ts'
import { attachTokens, defaultDesign, type Design } from './designTokens.ts'
import {
  addNodeToProject,
  duplicateNodeInProject,
  findNode,
  findParent,
  getAncestorIds,
  insertAtDropInProject,
  moveNodeInProject,
  moveNodesInProject,
  removeNodeInProject,
  updateNodeInProject,
  wrapNodeInProject,
  type DropIntent,
  type NodePatch,
} from './tree.ts'
import type { Node, NodeType, Project } from './types.ts'
import type { EditorState } from './store.ts'

type SetState = (patch: Partial<EditorState>) => void
type GetState = () => EditorState
type CommitFn = (
  patch: { project: Project } & Record<string, unknown>,
  coalesceId?: string | null,
) => void

/**
 * Removes every id, deepest first: removing a parent first would take its
 * descendants with it and the later removals would silently do nothing.
 * Returns the project and whether anything was actually removed.
 */
function removeNodesDeepestFirst(
  project: Project,
  ids: string[],
  activePageId: string | null,
): { project: Project; removed: boolean } {
  const page = resolvePage(project, activePageId)
  const root = page?.root ?? null
  const ordered = root
    ? [...ids].sort((a, b) => getAncestorIds(root, b).length - getAncestorIds(root, a).length)
    : [...ids]
  let next = project
  let removed = false
  for (const id of ordered) {
    const result = removeNodeInProject(next, id, activePageId)
    if (result) {
      next = result.project
      removed = true
    }
  }
  return { project: next, removed }
}

/** The node the selection should move to after its node was deleted: the
 *  parent when it survived, otherwise nothing. */
function survivingParentId(
  page: Node | null,
  after: Project,
  primaryId: string,
  activePageId: string | null,
): string | null {
  if (!page) return null
  const parentCandidate = findParent(page, primaryId)
  const nextPage = resolvePage(after, activePageId)
  const survived =
    parentCandidate && nextPage && findNode(nextPage.root, parentCandidate.id)
      ? parentCandidate
      : null
  return survived?.id ?? null
}

export type NodeDeps = {
  set: SetState
  get: GetState
  commit: CommitFn
}

function addBlock({ get, set, commit }: NodeDeps, type: NodeType): boolean {
  const { project, selectedId, activePageId, locale } = get()
  const result = addNodeToProject(project, selectedId, type, activePageId)
  if (!result) {
    set({ lastInsertError: translate(locale, 'error.insert') })
    return false
  }
  commit({
    project: result.project,
    selectedId: result.node.id,
    lastInsertError: null,
  })
  return true
}

function dropBlock({ get, set, commit }: NodeDeps, type: NodeType, intent: DropIntent): boolean {
  const { project, activePageId, locale } = get()
  const result = insertAtDropInProject(project, type, intent, activePageId)
  if (!result) {
    set({ lastInsertError: translate(locale, 'error.drop'), dropPreview: null })
    return false
  }
  commit({
    project: result.project,
    selectedId: result.node.id,
    lastInsertError: null,
    dropPreview: null,
  })
  return true
}

function moveNodeTo({ get, set, commit }: NodeDeps, nodeId: string, intent: DropIntent): boolean {
  const { project, activePageId, locale } = get()
  const next = moveNodeInProject(project, nodeId, intent, activePageId)
  if (!next) {
    set({ lastInsertError: translate(locale, 'error.move'), dropPreview: null })
    return false
  }
  commit({
    project: next,
    selectedId: nodeId,
    lastInsertError: null,
    dropPreview: null,
  })
  return true
}

function moveNodes({ get, set, commit }: NodeDeps, ids: string[], intent: DropIntent): boolean {
  const { project, activePageId, locale } = get()
  const next = moveNodesInProject(project, ids, intent, activePageId)
  if (!next) {
    set({ lastInsertError: translate(locale, 'error.move'), dropPreview: null })
    return false
  }
  commit({
    project: next,
    selectedId: ids[ids.length - 1] ?? null,
    lastInsertError: null,
    dropPreview: null,
  })
  return true
}

/** The node with this id in any page of the project, or null. */
function findNodeById(project: Project, id: string): Node | null {
  for (const page of project.pages) {
    const found = findNode(page.root, id)
    if (found) return found
  }
  return null
}

function updateNodeById({ get, commit }: NodeDeps, id: string, patch: NodePatch): void {
  const { project, activePageId } = get()
  const linked = updateComponentInstances(project, id, patch, activePageId)
  const next = linked ?? updateNodeInProject(project, id, patch, activePageId)
  if (next) {
    // Attach the token signal to the node that changed, on exact scale
    // matches only: a written value that equals a scale step records the
    // token; anything off-scale stays untouched.
    const design: Design = project.design ?? defaultDesign()
    const changed = findNodeById(next, id)
    const tagged = changed ? attachTokens(design, changed) : null
    const withTokens =
      tagged && tagged.tokens
        ? updateNodeInProject(next, id, { tokens: tagged.tokens }, activePageId)
        : next
    commit({ project: withTokens ?? next, selectedId: id }, id)
  }
}

function duplicateNodes({ get, commit }: NodeDeps, ids: string[]): boolean {
  const { project, activePageId } = get()
  if (ids.length === 0) return false
  let next = project
  const created: string[] = []
  for (const id of ids) {
    const result = duplicateNodeInProject(next, id, activePageId)
    if (!result) continue
    next = result.project
    created.push(result.node.id)
  }
  if (created.length === 0) return false
  commit({
    project: next,
    selectedId: created[created.length - 1],
    lastInsertError: null,
    dropPreview: null,
  })
  return true
}

function deleteNodes({ get, set, commit }: NodeDeps, ids: string[]): boolean {
  const { project, activePageId, locale } = get()
  if (ids.length === 0) return false
  const page = resolvePage(project, activePageId)?.root ?? null
  const removed = removeNodesDeepestFirst(project, ids, activePageId)
  if (!removed.removed) {
    set({ lastInsertError: translate(locale, 'error.deleteRoot') })
    return false
  }
  const primaryId = ids[ids.length - 1]
  commit({
    project: removed.project,
    selectedId: primaryId
      ? survivingParentId(page, removed.project, primaryId, activePageId)
      : null,
    lastInsertError: null,
    dropPreview: null,
  })
  return true
}

function wrapSelected({ get, commit }: NodeDeps, type: NodeType): boolean {
  const { project, selectedId, activePageId } = get()
  if (!selectedId) return false
  const result = wrapNodeInProject(project, selectedId, type, activePageId)
  if (!result) return false
  commit({
    project: result.project,
    selectedId: result.wrapper.id,
    lastInsertError: null,
    dropPreview: null,
  })
  return true
}

/** Everything that adds, drops, moves, duplicates, updates, wraps or deletes
 *  nodes: the tree mutations. Each action is a module-level function so the
 *  factory stays a thin wiring table. */
export function createNodeActions({ set, get, commit }: NodeDeps) {
  const deps: NodeDeps = { set, get, commit }
  return {
    addBlock: (type: NodeType) => addBlock(deps, type),

    dropBlock: (type: NodeType, intent: DropIntent) => dropBlock(deps, type, intent),

    moveNodeTo: (nodeId: string, intent: DropIntent) => moveNodeTo(deps, nodeId, intent),

    moveNodes: (ids: string[], intent: DropIntent) => moveNodes(deps, ids, intent),

    updateNodeById: (id: string, patch: NodePatch) => updateNodeById(deps, id, patch),

    duplicateSelected: () => {
      const { selectedId } = get()
      return selectedId ? duplicateNodes(deps, [selectedId]) : false
    },

    duplicateNodes: (ids: string[]) => duplicateNodes(deps, ids),

    deleteSelected: () => {
      const { selectedId } = get()
      return selectedId ? deleteNodes(deps, [selectedId]) : false
    },

    deleteNodes: (ids: string[]) => deleteNodes(deps, ids),

    wrapSelected: (type: NodeType) => wrapSelected(deps, type),
  }
}
