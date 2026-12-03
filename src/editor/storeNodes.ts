import { translate } from './i18n.ts'
import { updateComponentInstances } from './components.ts'
import { resolvePage } from './pages.ts'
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

/** Everything that adds, drops, moves, duplicates, updates, wraps or deletes
 *  nodes: the tree mutations. */
export function createNodeActions({ set, get, commit }: NodeDeps) {
  return {
    addBlock: (type: NodeType) => {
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
    },

    dropBlock: (type: NodeType, intent: DropIntent) => {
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
    },

    moveNodeTo: (nodeId: string, intent: DropIntent) => {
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
    },

    moveNodes: (ids: string[], intent: DropIntent) => {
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
    },

    updateNodeById: (id: string, patch: NodePatch) => {
      const { project, activePageId } = get()
      const linked = updateComponentInstances(project, id, patch, activePageId)
      const next = linked ?? updateNodeInProject(project, id, patch, activePageId)
      if (next) commit({ project: next, selectedId: id }, id)
    },

    duplicateSelected: () => {
      const { selectedId } = get()
      return selectedId ? get().duplicateNodes([selectedId]) : false
    },

    duplicateNodes: (ids: string[]) => {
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
    },

    deleteSelected: () => {
      const { selectedId } = get()
      return selectedId ? get().deleteNodes([selectedId]) : false
    },

    deleteNodes: (ids: string[]) => {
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
    },

    wrapSelected: (type: NodeType) => {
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
    },
  }
}
