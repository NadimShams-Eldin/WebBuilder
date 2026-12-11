import { create } from 'zustand'
import { loadChromePrefs, saveChromePrefs, type EditorTheme, type Locale } from './chromePrefs.ts'
export type { EditorTheme, Locale } from './chromePrefs.ts'
import { createDemoProject } from './demoProject.ts'
import { isDemoRequest } from './demoMode.ts'
import {
  loadLayoutPrefs,
  saveLayoutPrefs,
  type Density,
  type EditorLayout,
  type EditorPanels,
  type LeftTab,
  type PanelId,
  type PanelWidths,
  type RightTab,
} from './layoutPrefs.ts'
import {
  loadWorkspacesPrefs,
  matchingWorkspaceId,
  workspaceList,
  type WorkspacePreset,
} from './workspaces.ts'
import type { PublishHrefs } from './share.ts'
import { loadPersistedSession, savePersistedSession } from './persist.ts'
import {
  canRedo,
  canUndo,
  emptyHistory,
  pushHistory,
  shouldCoalesceUpdate,
  snapshotOf,
  type CoalesceState,
  type HistoryState,
} from './history.ts'
import { resolvePage } from './pages.ts'
import { type DropIntent, type NodePatch } from './tree.ts'
import type { Asset, NodeStyle, NodeType, Page, Project } from './types.ts'
import { DEVICE_WIDTHS, deviceWidths, loadViewportPrefs, type Device } from './viewport.ts'
import { defaultDesign } from './designTokens.ts'
import { createAssetActions } from './storeAssets.ts'
import { createNodeActions } from './storeNodes.ts'
import { createProjectActions } from './storeProject.ts'
import { createSelectionActions } from './storeSelection.ts'
import { createChromeActions } from './storeChrome.ts'
import { createViewportActions } from './storeViewport.ts'
import { useDesignStore } from './designStore.ts'

export type { Device }
export { DEVICE_WIDTHS, deviceWidths }

export type { LeftTab, RightTab } from './layoutPrefs.ts'

export type WorkspaceMode = 'compose' | 'preview'

export type EditorState = {
  project: Project
  /** true only for projects created inside the app; imported/shared/persisted-unknown
   *  content is untrusted and must render without iframe allow-same-origin. */
  projectTrusted: boolean
  selectedId: string | null
  activePageId: string | null
  paletteOpen: boolean
  shortcutsOpen: boolean
  publishOpen: boolean
  lastPublish: { siteId: string; hrefs: PublishHrefs } | null
  demoMode: boolean
  device: Device
  zoom: number
  lastInsertError: string | null
  workspace: WorkspaceMode
  rightTab: RightTab
  leftTab: LeftTab
  panels: EditorPanels
  panelWidths: PanelWidths
  gridOverlay: boolean
  density: Density
  panelFontScale: number
  activeWorkspaceId: string
  hasCustomWorkspace: boolean
  dropPreview: DropIntent | null
  timelineOpen: boolean
  playhead: number
  history: HistoryState
  theme: EditorTheme
  locale: Locale
  setProject: (project: Project) => void
  /** Writes a project produced by the design store through the same save path
   *  as every other project mutation, so design edits persist with the
   *  project (localStorage, export and share all read this one object). */
  persistDesignProject: (project: Project) => void
  setSelectedId: (id: string | null) => void
  setActivePage: (pageId: string) => void
  setPaletteOpen: (open: boolean) => void
  setShortcutsOpen: (open: boolean) => void
  setPublishOpen: (open: boolean) => void
  setDevice: (device: Device) => void
  setZoom: (zoom: number) => void
  setWorkspace: (mode: WorkspaceMode) => void
  setRightTab: (tab: RightTab) => void
  setLeftTab: (tab: LeftTab) => void
  setPanelVisible: (panel: PanelId, visible: boolean) => void
  setPanelWidth: (panel: PanelId, width: number) => void
  togglePanel: (panel: PanelId) => void
  setGridOverlay: (on: boolean) => void
  toggleGridOverlay: () => void
  resetLayout: () => void
  setDensity: (density: Density) => void
  setPanelFontScale: (scale: number) => void
  applyWorkspace: (id: string) => boolean
  saveCustomWorkspace: () => void
  workspacePresets: () => WorkspacePreset[]
  setDropPreview: (preview: DropIntent | null) => void
  setTimelineOpen: (open: boolean) => void
  toggleTimeline: () => void
  setPlayhead: (seconds: number) => void
  setTheme: (theme: EditorTheme) => void
  setLocale: (locale: Locale) => void
  addBlock: (type: NodeType) => boolean
  dropBlock: (type: NodeType, intent: DropIntent) => boolean
  moveNodeTo: (nodeId: string, intent: DropIntent) => boolean
  moveNodes: (ids: string[], intent: DropIntent) => boolean
  multiIds: string[]
  setMultiIds: (ids: string[]) => void
  lastSaveError: 'quota' | 'unavailable' | 'unknown' | null
  /** The last successful design import's confirmation, for the panel notice. */
  lastNotice: string | null
  updateSelected: (patch: NodePatch) => void
  updateNodeById: (id: string, patch: NodePatch) => void
  duplicateSelected: () => boolean
  deleteSelected: () => boolean
  duplicateNodes: (ids: string[]) => boolean
  deleteNodes: (ids: string[]) => boolean
  wrapSelected: (type: NodeType) => boolean
  createComponentFromSelected: (name?: string) => boolean
  insertComponent: (componentId: string) => boolean
  detachSelectedComponent: () => boolean
  renameComponentDef: (componentId: string, name: string) => boolean
  deleteComponentDef: (componentId: string) => boolean
  styleClipboard: NodeStyle | null
  copySelectedStyle: () => boolean
  pasteStyleToSelected: () => boolean
  selectParentOfSelected: () => boolean
  selectFirstChildOfSelected: () => boolean
  clearPage: () => boolean
  addPage: (name?: string) => boolean
  removePage: (pageId?: string) => boolean
  renamePage: (pageId: string, name: string) => boolean
  setPageSlug: (pageId: string, slug: string) => boolean
  loadDemo: () => void
  importProjectJson: (raw: string) => boolean
  /** Imports the Web-Ready Sizer theme.css block into the design scales. */
  importDesignCss: (raw: string) => boolean
  exportProjectJson: () => string
  exportSiteZip: () => Promise<boolean>
  publishSite: () => Promise<boolean>
  addAsset: (file: File) => Promise<Asset | null>
  removeAsset: (assetId: string) => boolean
  renameAsset: (assetId: string, name: string) => boolean
  replaceAsset: (assetId: string, file: File) => Promise<boolean>
  insertAsset: (assetId: string) => boolean
  undo: () => boolean
  redo: () => boolean
}

let coalesce: CoalesceState = null

export const useEditorStore = create<EditorState>((set, get) => {
  const commit = (
    patch: { project: Project; selectedId?: string | null; activePageId?: string | null } & Record<
      string,
      unknown
    >,
    coalesceId?: string | null,
  ) => {
    const state = get()
    const selectedId = patch.selectedId !== undefined ? patch.selectedId : state.selectedId
    const activePageId = patch.activePageId !== undefined ? patch.activePageId : state.activePageId
    const now = Date.now()
    const reuse = Boolean(coalesceId) && shouldCoalesceUpdate(coalesce, coalesceId ?? null, now)
    const history = reuse
      ? state.history
      : pushHistory(state.history, snapshotOf(state.project, state.selectedId, state.activePageId))
    coalesce = coalesceId ? { kind: 'update', id: coalesceId, at: now } : null
    set({ ...patch, selectedId, activePageId, history })
    persistProject({ project: patch.project, activePageId })
  }

  const initialViewport = loadViewportPrefs()
  const initialChrome = loadChromePrefs()
  const initialLayout = loadLayoutPrefs()
  const initialWorkspaces = loadWorkspacesPrefs()
  // The chrome factory reads the saved custom workspace through this ref, so
  // it must start from the loaded one; a null ref hides the saved workspace
  // after a reload (menu never offers it, applyWorkspace no-ops).
  const workspaceRef: { current: EditorLayout | null } = { current: initialWorkspaces.custom }
  const customWorkspaceInit = initialWorkspaces.custom
  const activeWorkspaceId =
    matchingWorkspaceId(initialLayout, initialWorkspaces.custom) ?? initialWorkspaces.activeId
  const persistChrome = (theme: EditorTheme, locale: Locale) => {
    saveChromePrefs({ theme, locale })
  }
  const layoutOf = (state: EditorState): EditorLayout => ({
    panels: state.panels,
    widths: state.panelWidths,
    gridOverlay: state.gridOverlay,
    leftTab: state.leftTab,
    rightTab: state.rightTab,
    density: state.density,
    panelFontScale: state.panelFontScale,
  })
  const persistLayout = (state: EditorState) => {
    const layout = layoutOf(state)
    saveLayoutPrefs(layout)
    const match = workspaceList(customWorkspaceInit).find(
      (item) => JSON.stringify(item.layout) === JSON.stringify(layout),
    )
    if (match && match.id !== state.activeWorkspaceId) set({ activeWorkspaceId: match.id })
  }
  const demoMode = isDemoRequest(typeof window === 'undefined' ? '' : window.location.search)
  const persisted = demoMode ? null : loadPersistedSession()
  const initialProject = persisted?.project ?? createDemoProject()

  const persistProject = (session: { project: Project; activePageId: string | null }) => {
    if (demoMode) return
    const result = savePersistedSession({ ...session, trusted: get().projectTrusted })
    set({ lastSaveError: result.ok ? null : result.error })
    // On a quota failure, open the asset panel so the user can free space
    // immediately instead of hunting for where projects keep their size.
    if (!result.ok && result.error === 'quota') set({ rightTab: 'assets' })
  }

  // Initialize design store from project's design, fallback to defaultDesign
  useDesignStore.setState({ design: initialProject.design ?? defaultDesign() })

  return {
    ...createChromeActions(set, get, {
      persistLayout,
      persistChrome,
      resetCoalesce: () => {
        coalesce = null
      },
      customWorkspace: workspaceRef,
    }),
    ...createViewportActions(set, get),
    ...createAssetActions(set, get, commit),
    ...createNodeActions({ set, get, commit }),
    ...createSelectionActions({ set, get, commit }),
    ...createProjectActions({
      set,
      get,
      commit,
      persistProject,
      resetCoalesce: () => {
        coalesce = null
      },
    }),
    persistDesignProject: (project: Project) => {
      // A design edit is its own history entry: without the reset the next
      // keystroke inside the coalesce window would merge onto the snapshot
      // from BEFORE the design edit, and one undo would revert both together.
      coalesce = null
      set({ project })
      persistProject({ project, activePageId: get().activePageId })
    },
    project: initialProject,
    projectTrusted: persisted ? persisted.trusted === true : true,
    lastNotice: null,
    selectedId: null,
    multiIds: [],
    lastSaveError: null,
    activePageId: persisted?.activePageId ?? initialProject.pages[0]?.id ?? null,
    paletteOpen: false,
    shortcutsOpen: false,
    publishOpen: false,
    lastPublish: null,
    demoMode,
    device: initialViewport.device,
    zoom: initialViewport.zoom,
    lastInsertError: null,
    workspace: 'compose',
    rightTab: initialLayout.rightTab,
    leftTab: initialLayout.leftTab,
    panels: initialLayout.panels,
    panelWidths: initialLayout.widths,
    gridOverlay: initialLayout.gridOverlay,
    density: initialLayout.density,
    panelFontScale: initialLayout.panelFontScale,
    activeWorkspaceId,
    hasCustomWorkspace: customWorkspaceInit !== null,
    dropPreview: null,
    timelineOpen: false,
    playhead: 0,
    history: emptyHistory(),
    theme: initialChrome.theme,
    locale: initialChrome.locale,
    styleClipboard: null,
  }
})

export function getActivePage(project: Project, activePageId?: string | null): Page | undefined {
  return resolvePage(project, activePageId)
}

export function selectActivePage(state: EditorState): Page | undefined {
  return resolvePage(state.project, state.activePageId)
}

export function selectCanUndo(state: EditorState): boolean {
  return canUndo(state.history)
}

export function selectCanRedo(state: EditorState): boolean {
  return canRedo(state.history)
}
