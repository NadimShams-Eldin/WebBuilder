import { createDemoProject } from './demoProject.ts'
import { syncDesignFromProject } from './designStore.ts'
import { resolvePage } from './pages.ts'
import { createComponentActions } from './storeComponents.ts'
import { createIoActions } from './storeIo.ts'
import { createNodeActions } from './storeNodes.ts'
import { createPageActions } from './storePages.ts'
import { redoHistory, snapshotOf, undoHistory } from './history.ts'
import type { Project } from './types.ts'
import type { EditorState } from './store.ts'
import type { ProjectCommitPatch } from './storeTypes.ts'

type SetState = (patch: Partial<EditorState>) => void
type GetState = () => EditorState
type CommitFn = (patch: ProjectCommitPatch, coalesceId?: string | null) => void

export type ProjectDeps = {
  set: SetState
  get: GetState
  commit: CommitFn
  persistProject: (session: { project: Project; activePageId: string | null }) => void
  resetCoalesce: () => void
}

/** Selection, pages, history and project io actions. */
export function createProjectActions(deps: ProjectDeps) {
  const { set, get, commit, persistProject, resetCoalesce } = deps

  /** A history step installs a snapshot wholesale: the design follows it, the
   *  coalesce window closes, and the session persists. */
  const restore = (result: NonNullable<ReturnType<typeof undoHistory>>) => {
    resetCoalesce()
    set({
      project: result.snapshot.project,
      selectedId: result.snapshot.selectedId,
      activePageId: result.snapshot.activePageId,
      history: result.history,
      lastInsertError: null,
      dropPreview: null,
    })
    // the snapshot carries its own design: the manager must follow it
    syncDesignFromProject(result.snapshot.project)
    persistProject({
      project: result.snapshot.project,
      activePageId: result.snapshot.activePageId,
    })
    return true
  }

  return {
    ...createNodeActions({ set, get, commit }),
    ...createPageActions({ set, get, commit }),
    ...createComponentActions({ set, get, commit }),
    ...createIoActions({ set, get, commit, persistProject, resetCoalesce }),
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

    loadDemo: () => {
      const project = createDemoProject()
      // projectTrusted يُوضع داخل patch الـ commit نفسها حتى يُحفظ أول
      // write ذرياً كـ trusted:true؛ الحذف من set() المنفصل يُبقي على trust
      // داخل commit، ولا يرفع undo/redo الثقة (يحدّث content فقط).
      commit({
        project,
        activePageId: project.pages[0]?.id ?? null,
        selectedId: null,
        lastInsertError: null,
        dropPreview: null,
        projectTrusted: true,
      })
      syncDesignFromProject(project)
    },

    setProject: (project: Project) => {
      // setProject يُثبّت مشروعاً أُنشئ محلياً داخل التطبيق، وليس setter عام
      // للمحتوى المستورد/المشترك. projectTrusted يُوضع داخل patch الـ commit
      // نفسها حتى يُحفظ أول write ذرياً كـ trusted:true.
      commit({
        project,
        activePageId: project.pages[0]?.id ?? null,
        selectedId: null,
        lastInsertError: null,
        projectTrusted: true,
      })
      syncDesignFromProject(project)
    },

    undo: () => {
      const state = get()
      const result = undoHistory(
        state.history,
        snapshotOf(state.project, state.selectedId, state.activePageId),
      )
      return result ? restore(result) : false
    },

    redo: () => {
      const state = get()
      const result = redoHistory(
        state.history,
        snapshotOf(state.project, state.selectedId, state.activePageId),
      )
      return result ? restore(result) : false
    },
  }
}
