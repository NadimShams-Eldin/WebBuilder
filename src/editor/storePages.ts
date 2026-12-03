import { translate } from './i18n.ts'
import {
  addPageToProject,
  removePageFromProject,
  renamePageInProject,
  setPageSlugInProject,
} from './pages.ts'
import type { Project } from './types.ts'
import type { EditorState } from './store.ts'

type SetState = (patch: Partial<EditorState>) => void
type GetState = () => EditorState
type CommitFn = (
  patch: { project: Project } & Record<string, unknown>,
  coalesceId?: string | null,
) => void

export type PageDeps = {
  set: SetState
  get: GetState
  commit: CommitFn
}

/** Page actions: adding, removing, renaming and re-slugging pages. */
export function createPageActions({ set, get, commit }: PageDeps) {
  return {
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
  }
}
