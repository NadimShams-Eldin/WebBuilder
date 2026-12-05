import { selectCanRedo, selectCanUndo, useEditorStore } from '../editor/store.ts'

/** Every store value the menu bar reads, subscribed once. Memoizing the menu
 *  model stays the caller's job: its dependency list is exactly these values,
 *  so the model rebuilds only when one of them changes. */
export type MenuBarStore = ReturnType<typeof useMenuBarStore>

export function useMenuBarStore() {
  const undo = useEditorStore((s) => s.undo)
  const redo = useEditorStore((s) => s.redo)
  const canUndo = useEditorStore(selectCanUndo)
  const canRedo = useEditorStore(selectCanRedo)
  const duplicateSelected = useEditorStore((s) => s.duplicateSelected)
  const deleteSelected = useEditorStore((s) => s.deleteSelected)
  const clearPage = useEditorStore((s) => s.clearPage)
  const loadDemo = useEditorStore((s) => s.loadDemo)
  const project = useEditorStore((s) => s.project)
  const setProject = useEditorStore((s) => s.setProject)
  const selectedId = useEditorStore((s) => s.selectedId)
  const addPage = useEditorStore((s) => s.addPage)
  const removePage = useEditorStore((s) => s.removePage)
  const setActivePage = useEditorStore((s) => s.setActivePage)
  const activePageId = useEditorStore((s) => s.activePageId)
  const theme = useEditorStore((s) => s.theme)
  const setTheme = useEditorStore((s) => s.setTheme)
  const locale = useEditorStore((s) => s.locale)
  const setLocale = useEditorStore((s) => s.setLocale)
  const panels = useEditorStore((s) => s.panels)
  const togglePanel = useEditorStore((s) => s.togglePanel)
  const gridOverlay = useEditorStore((s) => s.gridOverlay)
  const toggleGridOverlay = useEditorStore((s) => s.toggleGridOverlay)
  const timelineOpen = useEditorStore((s) => s.timelineOpen)
  const toggleTimeline = useEditorStore((s) => s.toggleTimeline)
  const setLeftTab = useEditorStore((s) => s.setLeftTab)
  const setRightTab = useEditorStore((s) => s.setRightTab)
  const setPanelVisible = useEditorStore((s) => s.setPanelVisible)
  const resetLayout = useEditorStore((s) => s.resetLayout)
  const workspace = useEditorStore((s) => s.workspace)
  const setWorkspace = useEditorStore((s) => s.setWorkspace)
  const setShortcutsOpen = useEditorStore((s) => s.setShortcutsOpen)
  const demoMode = useEditorStore((s) => s.demoMode)
  const density = useEditorStore((s) => s.density)
  const panelFontScale = useEditorStore((s) => s.panelFontScale)
  const activeWorkspaceId = useEditorStore((s) => s.activeWorkspaceId)
  const workspacePresets = useEditorStore((s) => s.workspacePresets)
  const applyWorkspace = useEditorStore((s) => s.applyWorkspace)
  const saveCustomWorkspace = useEditorStore((s) => s.saveCustomWorkspace)
  const setDensity = useEditorStore((s) => s.setDensity)
  const setPanelFontScale = useEditorStore((s) => s.setPanelFontScale)

  return {
    undo,
    redo,
    canUndo,
    canRedo,
    duplicateSelected,
    deleteSelected,
    clearPage,
    loadDemo,
    project,
    setProject,
    selectedId,
    addPage,
    removePage,
    setActivePage,
    activePageId,
    theme,
    setTheme,
    locale,
    setLocale,
    panels,
    togglePanel,
    gridOverlay,
    toggleGridOverlay,
    timelineOpen,
    toggleTimeline,
    setLeftTab,
    setRightTab,
    setPanelVisible,
    resetLayout,
    workspace,
    setWorkspace,
    setShortcutsOpen,
    demoMode,
    density,
    panelFontScale,
    activeWorkspaceId,
    workspacePresets,
    applyWorkspace,
    saveCustomWorkspace,
    setDensity,
    setPanelFontScale,
  }
}
