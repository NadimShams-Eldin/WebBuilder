import {
  createComponentFromNode,
  deleteComponent,
  detachInstance,
  insertComponentInstance,
  renameComponent,
} from './components.ts'
import { translate } from './i18n.ts'
import type { Project } from './types.ts'
import type { EditorState } from './store.ts'

type SetState = (patch: Partial<EditorState>) => void
type GetState = () => EditorState
type CommitFn = (
  patch: { project: Project } & Record<string, unknown>,
  coalesceId?: string | null,
) => void

export type ComponentDeps = {
  set: SetState
  get: GetState
  commit: CommitFn
}

/** Component definition actions: turning a selection into a reusable block,
 *  inserting and detaching instances, renaming and deleting definitions. */
export function createComponentActions({ set, get, commit }: ComponentDeps) {
  return {
    createComponentFromSelected: (name?: string) => {
      const { project, selectedId, activePageId, locale } = get()
      if (!selectedId) return false
      const result = createComponentFromNode(project, selectedId, activePageId, name)
      if (!result) {
        set({ lastInsertError: translate(locale, 'error.component') })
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

    insertComponent: (componentId: string) => {
      const { project, selectedId, activePageId, locale } = get()
      const result = insertComponentInstance(project, componentId, selectedId, activePageId)
      if (!result) {
        set({ lastInsertError: translate(locale, 'error.insert') })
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

    detachSelectedComponent: () => {
      const { project, selectedId, activePageId } = get()
      if (!selectedId) return false
      const next = detachInstance(project, selectedId, activePageId)
      if (!next) return false
      commit({ project: next, selectedId, lastInsertError: null, dropPreview: null })
      return true
    },

    renameComponentDef: (componentId: string, name: string) => {
      const { project } = get()
      const next = renameComponent(project, componentId, name)
      if (!next) return false
      commit({ project: next })
      return true
    },

    deleteComponentDef: (componentId: string) => {
      const { project } = get()
      const next = deleteComponent(project, componentId)
      if (!next) return false
      commit({ project: next })
      return true
    },
  }
}
