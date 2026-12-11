import { createDemoProject } from './demoProject.ts'
import { defaultDesign } from './designTokens.ts'
import { mergeDesign, parseThemeBlock } from './designImport.ts'
import { syncDesignFromProject, useDesignStore } from './designStore.ts'
import { translate } from './i18n.ts'
import { resolvePage } from './pages.ts'
import { parseProjectJson, serializeProject } from './projectJson.ts'
import { createComponentActions } from './storeComponents.ts'
import { createNodeActions } from './storeNodes.ts'
import { createPageActions } from './storePages.ts'
import { redoHistory, snapshotOf, undoHistory } from './history.ts'
import type { Project } from './types.ts'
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

/** Selection, pages, history and project io actions. */
export function createProjectActions(deps: ProjectDeps) {
  const { set, get, commit, persistProject, resetCoalesce } = deps
  return {
    ...createNodeActions({ set, get, commit }),
    ...createPageActions({ set, get, commit }),
    ...createComponentActions({ set, get, commit }),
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
      commit({
        project,
        activePageId: project.pages[0]?.id ?? null,
        selectedId: null,
        lastInsertError: null,
        dropPreview: null,
      })
      syncDesignFromProject(project)
      set({ projectTrusted: true })
    },

    setProject: (project: Project) => {
      commit({
        project,
        activePageId: project.pages[0]?.id ?? null,
        selectedId: null,
        lastInsertError: null,
      })
      syncDesignFromProject(project)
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
      syncDesignFromProject(parsed.project)
      set({ projectTrusted: false })
      return true
    },

    exportProjectJson: () => serializeProject(get().project),

    /** Imports the Web-Ready Sizer theme block into the project's design: the
     *  kinds the file carries replace those scales, the rest stay. */
    importDesignCss: (raw: string) => {
      const { locale } = get()
      const parsed = parseThemeBlock(raw)
      if (!parsed) {
        set({ lastInsertError: translate(locale, 'adobe.noTheme'), lastNotice: null })
        return false
      }
      const project = get().project
      const design = mergeDesign(project.design ?? defaultDesign(), parsed)
      useDesignStore.setState({ design })
      // a project-level replacement is its own event boundary: without the
      // reset the next edit inside the coalesce window would merge onto the
      // snapshot from before the import, and one undo would revert both
      resetCoalesce()
      set({
        project: { ...project, design },
        lastInsertError: null,
        lastNotice: translate(locale, 'adobe.imported'),
      })
      persistProject({ project: { ...project, design }, activePageId: get().activePageId })
      return true
    },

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
      // the snapshot carries its own design: the manager must follow it
      syncDesignFromProject(result.snapshot.project)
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
      syncDesignFromProject(result.snapshot.project)
      persistProject({
        project: result.snapshot.project,
        activePageId: result.snapshot.activePageId,
      })
      return true
    },
  }
}
