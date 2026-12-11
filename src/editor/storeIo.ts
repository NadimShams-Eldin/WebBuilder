import { defaultDesign } from './designTokens.ts'
import { mergeDesign, parseThemeBlock } from './designImport.ts'
import { syncDesignFromProject, useDesignStore } from './designStore.ts'
import { translate } from './i18n.ts'
import { parseProjectJson, serializeProject } from './projectJson.ts'
import type { ProjectDeps } from './storeProject.ts'

/** What the io actions need: the same wiring as the project actions. */
export type IoDeps = Pick<
  ProjectDeps,
  'set' | 'get' | 'commit' | 'persistProject' | 'resetCoalesce'
>

/** The project-level io actions: the JSON import/export and the design import
 *  (the Adobe bridge). Split out of storeProject so that factory keeps its
 *  selection, history and page wiring in one short function. */
export function createIoActions(deps: IoDeps) {
  const { set, get, commit, persistProject, resetCoalesce } = deps
  return {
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
  }
}
