import { createDemoProject } from './demoProject.ts'
import { translate } from './i18n.ts'
import {
  addPageToProject,
  removePageFromProject,
  renamePageInProject,
  resolvePage,
  setPageSlugInProject,
} from './pages.ts'
import { parseProjectJson, serializeProject } from './projectJson.ts'
import {
  createComponentFromNode,
  deleteComponent,
  detachInstance,
  insertComponentInstance,
  renameComponent,
  updateComponentInstances,
} from './components.ts'
import {
  addNodeToProject,
  clearPageInProject,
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
import { redoHistory, snapshotOf, undoHistory } from './history.ts'
import type { NodeType, Project } from './types.ts'
import type { EditorState } from './store.ts'

type SetState = (patch: Partial<EditorState>) => void
type GetState = () => EditorState
type CommitFn = (
  patch: { project: Project } & Record<string, unknown>,
  coalesceId?: string | null,
) => void

export type ProjectDeps = {
  set: SetState
  get: GetState
  commit: CommitFn
  persistProject: (session: { project: Project; activePageId: string | null }) => void
  resetCoalesce: () => void
}

/** Project, page, component, selection, clipboard and history actions. */
export function createProjectActions(deps: ProjectDeps) {
  const { set, get, commit, persistProject, resetCoalesce } = deps
  return {
    setSelectedId: (selectedId: string | null) => {
      resetCoalesce()
      set({ selectedId, lastInsertError: null })
    },

    setActivePage: (pageId: string) => {
      const state = get()
      const page = resolvePage(state.project, pageId)
      if (!page) return
      resetCoalesce()
      set({ activePageId: page.id, selectedId: null, lastInsertError: null, dropPreview: null })
      persistProject({ project: state.project, activePageId: page.id })
    },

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

    setMultiIds: (ids: string[]) => set({ multiIds: ids }),

    updateSelected: (patch: NodePatch) => {
      const { selectedId } = get()
      if (selectedId) get().updateNodeById(selectedId, patch)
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
      if (!removed) {
        set({ lastInsertError: translate(locale, 'error.deleteRoot') })
        return false
      }
      const primaryId = ids[ids.length - 1]
      const parentCandidate = page && primaryId ? findParent(page.root, primaryId) : null
      const nextPage = resolvePage(next, activePageId)
      const parent =
        parentCandidate && nextPage && findNode(nextPage.root, parentCandidate.id)
          ? parentCandidate
          : null
      commit({
        project: next,
        selectedId: parent?.id ?? null,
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

    addPage: (name?: string) => {
      const { project, locale } = get()
      const label = name?.trim() || translate(locale, 'pages.new')
      const result = addPageToProject(project, label)
      commit({
        project: result.project,
        activePageId: result.page.id,
        selectedId: null,
        lastInsertError: null,
        dropPreview: null,
      })
      return true
    },

    removePage: (pageId?: string) => {
      const { project, activePageId, locale } = get()
      const result = removePageFromProject(project, pageId ?? activePageId ?? '')
      if (!result) {
        set({ lastInsertError: translate(locale, 'error.deleteLastPage') })
        return false
      }
      commit({
        project: result.project,
        activePageId: result.activePageId,
        selectedId: null,
        lastInsertError: null,
        dropPreview: null,
      })
      return true
    },

    renamePage: (pageId: string, name: string) => {
      const { project } = get()
      const next = renamePageInProject(project, pageId, name)
      if (!next) return false
      commit({ project: next })
      return true
    },

    setPageSlug: (pageId: string, slug: string) => {
      const { project } = get()
      const next = setPageSlugInProject(project, pageId, slug)
      if (!next) return false
      commit({ project: next })
      return true
    },

    loadDemo: () => {
      const project = createDemoProject()
      commit({
        project,
        activePageId: project.pages[0]?.id ?? null,
        selectedId: null,
        lastInsertError: null,
        dropPreview: null,
      })
      set({ projectTrusted: true })
    },

    setProject: (project: Project) => {
      commit({
        project,
        activePageId: project.pages[0]?.id ?? null,
        selectedId: null,
        lastInsertError: null,
      })
      set({ projectTrusted: true })
    },

    importProjectJson: (raw: string) => {
      const { locale } = get()
      const parsed = parseProjectJson(raw)
      if (!parsed.ok) {
        set({ lastInsertError: translate(locale, `error.import.${parsed.error}`) })
        return false
      }
      commit({
        project: parsed.project,
        activePageId: parsed.project.pages[0]?.id ?? null,
        selectedId: null,
        lastInsertError: null,
        dropPreview: null,
      })
      set({ projectTrusted: false })
      return true
    },

    exportProjectJson: () => serializeProject(get().project),

    undo: () => {
      const state = get()
      const result = undoHistory(
        state.history,
        snapshotOf(state.project, state.selectedId, state.activePageId),
      )
      if (!result) return false
      resetCoalesce()
      set({
        project: result.snapshot.project,
        selectedId: result.snapshot.selectedId,
        activePageId: result.snapshot.activePageId,
        history: result.history,
        lastInsertError: null,
        dropPreview: null,
      })
      persistProject({
        project: result.snapshot.project,
        activePageId: result.snapshot.activePageId,
      })
      return true
    },

    redo: () => {
      const state = get()
      const result = redoHistory(
        state.history,
        snapshotOf(state.project, state.selectedId, state.activePageId),
      )
      if (!result) return false
      resetCoalesce()
      set({
        project: result.snapshot.project,
        selectedId: result.snapshot.selectedId,
        activePageId: result.snapshot.activePageId,
        history: result.history,
        lastInsertError: null,
        dropPreview: null,
      })
      persistProject({
        project: result.snapshot.project,
        activePageId: result.snapshot.activePageId,
      })
      return true
    },
  }
}
