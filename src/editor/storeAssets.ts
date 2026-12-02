import {
  addAssetToProject,
  insertAssetImage,
  readFileAsAsset,
  removeAssetFromProject,
  renameAssetInProject,
  replaceAssetInProject,
} from './assets.ts'
import { translate } from './i18n.ts'
import { publishProject, type PublishHrefs } from './share.ts'
import type { Asset, Project } from './types.ts'
import type { EditorState } from './store.ts'

type SetState = (patch: Partial<EditorState>) => void
type GetState = () => EditorState
type CommitFn = (
  patch: { project: Project } & Record<string, unknown>,
  coalesceId?: string | null,
) => void

/** Asset library, site export and publish actions (extracted from the store creator). */
export function createAssetActions(set: SetState, get: GetState, commit: CommitFn) {
  return {
    exportSiteZip: async () => {
      const { project, locale } = get()
      try {
        const { downloadSiteZip } = await import('../export/zip.ts')
        await downloadSiteZip(project)
        set({ lastInsertError: null })
        return true
      } catch {
        set({ lastInsertError: translate(locale, 'error.export.failed') })
        return false
      }
    },

    publishSite: async () => {
      const { project, locale } = get()
      const origin = typeof window === 'undefined' ? '' : window.location.origin
      const pathname = typeof window === 'undefined' ? '/' : window.location.pathname
      try {
        const result = await publishProject(project, { origin, pathname })
        if (!result.ok) {
          set({ lastInsertError: translate(locale, 'error.publish.quota'), publishOpen: true })
          return false
        }
        set({
          lastInsertError: null,
          publishOpen: true,
          lastPublish: { siteId: result.site.id, hrefs: result.hrefs as PublishHrefs },
        })
        return true
      } catch {
        set({ lastInsertError: translate(locale, 'error.publish.failed'), publishOpen: true })
        return false
      }
    },

    addAsset: async (file: File) => {
      const locale = get().locale
      const result = await readFileAsAsset(file)
      if (!result.ok) {
        set({ lastInsertError: translate(locale, `error.asset.${result.error}`) })
        return null
      }
      const { project } = get()
      const next = addAssetToProject(project, result.asset)
      const asset = next.assets[next.assets.length - 1]
      commit({ project: next, lastInsertError: null })
      return asset
    },

    removeAsset: (assetId: string) => {
      const { project } = get()
      if (!project.assets.some((asset) => asset.id === assetId)) return false
      commit({ project: removeAssetFromProject(project, assetId) })
      return true
    },

    renameAsset: (assetId: string, name: string) => {
      const { project } = get()
      const next = renameAssetInProject(project, assetId, name)
      if (!next) return false
      commit({ project: next })
      return true
    },

    replaceAsset: async (assetId: string, file: File) => {
      const locale = get().locale
      const result = await readFileAsAsset(file)
      if (!result.ok) {
        set({ lastInsertError: translate(locale, `error.asset.${result.error}`) })
        return false
      }
      const { project } = get()
      if (!project.assets.some((asset) => asset.id === assetId)) return false
      const next = replaceAssetInProject(project, assetId, {
        mimeType: result.asset.mimeType,
        src: result.asset.src,
      })
      if (!next) return false
      commit({ project: next, lastInsertError: null })
      return true
    },

    insertAsset: (assetId: string) => {
      const { project, selectedId, activePageId, locale } = get()
      const result = insertAssetImage(project, assetId, selectedId, activePageId)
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
  }
}

export type AssetActions = ReturnType<typeof createAssetActions>
export type { Asset }
