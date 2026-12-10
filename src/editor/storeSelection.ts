import { resolvePage } from './pages.ts'
import { clearPageInProject, findNode, findParent, type NodePatch } from './tree.ts'
import type { Project } from './types.ts'
import type { EditorState } from './store.ts'

type SetState = (patch: Partial<EditorState>) => void
type GetState = () => EditorState
type CommitFn = (
  patch: { project: Project } & Record<string, unknown>,
  coalesceId?: string | null,
) => void

export type SelectionDeps = {
  set: SetState
  get: GetState
  commit: CommitFn
}

/** Selection walking, the style clipboard, and clearing the page. */
export function createSelectionActions({ set, get, commit }: SelectionDeps) {
  return {
    setMultiIds: (ids: string[]) => set({ multiIds: ids }),

    updateSelected: (patch: NodePatch) => {
      const { selectedId } = get()
      if (selectedId) get().updateNodeById(selectedId, patch)
    },

    selectParentOfSelected: () => {
      const { project, activePageId, selectedId } = get()
      if (!selectedId) return false
      const page = resolvePage(project, activePageId)
      if (!page || page.root.id === selectedId) return false
      const parent = findParent(page.root, selectedId)
      if (!parent) return false
      set({ selectedId: parent.id, lastInsertError: null, dropPreview: null })
      return true
    },

    selectFirstChildOfSelected: () => {
      const { project, activePageId, selectedId } = get()
      if (!selectedId) return false
      const page = resolvePage(project, activePageId)
      const node = page ? findNode(page.root, selectedId) : null
      const child = node?.children[0]
      if (!child) return false
      set({ selectedId: child.id, lastInsertError: null, dropPreview: null })
      return true
    },

    copySelectedStyle: () => {
      const { project, selectedId, activePageId } = get()
      const page = resolvePage(project, activePageId)
      const node = page && selectedId ? findNode(page.root, selectedId) : null
      if (!node) return false
      set({ styleClipboard: { ...node.style } })
      return true
    },

    pasteStyleToSelected: () => {
      const { styleClipboard, selectedId } = get()
      if (!styleClipboard || !selectedId) return false
      get().updateNodeById(selectedId, { style: { ...styleClipboard } })
      return true
    },

    clearPage: () => {
      const { project, activePageId } = get()
      const page = resolvePage(project, activePageId)
      if (!page) return false
      const next = clearPageInProject(project, page.id)
      if (!next) return false
      commit({
        project: next,
        selectedId: page.root.id,
        lastInsertError: null,
        dropPreview: null,
      })
      return true
    },
  }
}
