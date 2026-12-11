import { createProject } from '../editor/createProject.ts'
import type { MenuBarDeps } from './menuModel.ts'
import type { PaletteIO } from './paletteCommands.ts'
import type { MenuBarStore } from './useMenuBarStore.ts'

/** Everything the menu bar needs: the store values the hook selected, the
 *  translation function, the project IO port and the two derived flags. */
type MenuBarInput = MenuBarStore & {
  t: (key: string) => string
  io: PaletteIO
  openAbout: () => void
  preview: boolean
  canDelete: boolean
  canClear: boolean
}

/** The handlers every menu item dispatches to. Split out of the deps assembly
 *  so neither function grows past the size limit. */
function buildMenuActions(input: MenuBarInput): MenuBarDeps['actions'] {
  const {
    io,
    openAbout,
    setProject,
    loadDemo,
    undo,
    redo,
    duplicateSelected,
    deleteSelected,
    clearPage,
    addPage,
    removePage,
    setActivePage,
    setWorkspace,
    toggleGridOverlay,
    toggleTimeline,
    setPanelVisible,
    setLeftTab,
    setRightTab,
    togglePanel,
    setTheme,
    setLocale,
    applyWorkspace,
    saveCustomWorkspace,
    setDensity,
    setPanelFontScale,
    resetLayout,
    setShortcutsOpen,
  } = input
  return {
    newProject: () => setProject(createProject()),
    loadDemo,
    downloadDemo: () => {
      const link = document.createElement('a')
      link.href = 'demo/qitma-demo.json'
      link.download = 'qitma-demo.json'
      link.click()
    },
    importProject: () => io.importProject(),
    importDesign: () => io.importDesign(),
    exportProject: () => io.exportProject(),
    exportSite: () => void io.exportSite(),
    publishSite: () => void io.publishSite(),
    undo,
    redo,
    duplicateSelected: () => duplicateSelected(),
    deleteSelected: () => deleteSelected(),
    clearPage: () => clearPage(),
    addPage: () => addPage(),
    removePage: (id) => removePage(id),
    setActivePage: (id) => setActivePage(id),
    setWorkspace: (next) => setWorkspace(next),
    toggleGridOverlay,
    toggleTimeline: () => toggleTimeline(),
    setPanelVisible: (panel, visible) => setPanelVisible(panel, visible),
    setLeftTab: (tab) => setLeftTab(tab),
    setRightTab: (tab) => setRightTab(tab),
    togglePanel: (panel) => togglePanel(panel),
    setTheme: (next) => setTheme(next),
    setLocale: (next) => setLocale(next),
    applyWorkspace: (id) => {
      applyWorkspace(id)
    },
    saveCustomWorkspace,
    setDensity: (next) => setDensity(next),
    setPanelFontScale: (scale) => setPanelFontScale(scale),
    resetLayout,
    setShortcutsOpen: (value) => setShortcutsOpen(value),
    openAbout,
  }
}

/** Assembles the pure menu model's dependencies from the store values the
 *  hook selected. This wiring used to sit inside the hook's useMemo; as a pure
 *  function the hook stays small and the model keeps one input path. */
export function buildMenuBarDeps(input: MenuBarInput): MenuBarDeps {
  const {
    t,
    io,
    project,
    activePageId,
    demoMode,
    preview,
    canUndo,
    canRedo,
    canDelete,
    canClear,
    panels,
    gridOverlay,
    timelineOpen,
    theme,
    locale,
    activeWorkspaceId,
    workspacePresets,
    density,
    panelFontScale,
  } = input
  return {
    t,
    io: {
      importProject: () => io.importProject(),
      importDesign: () => io.importDesign(),
      exportProject: () => io.exportProject(),
      exportSite: () => void io.exportSite(),
      publishSite: () => void io.publishSite(),
    },
    project,
    activePageId,
    demoMode,
    preview,
    canUndo,
    canRedo,
    canDelete,
    canClear,
    panels,
    gridOverlay,
    timelineOpen,
    theme,
    locale,
    activeWorkspaceId,
    workspacePresets: workspacePresets(),
    density,
    panelFontScale,
    actions: buildMenuActions(input),
  }
}
