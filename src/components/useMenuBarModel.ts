import { useMemo } from 'react'
import { createProject } from '../editor/createProject.ts'
import { selectCanRedo, selectCanUndo, useEditorStore } from '../editor/store.ts'
import { useI18n } from '../editor/useI18n.ts'
import { useProjectIO } from './useProjectIO.ts'
import { buildMenus, type MenuDef } from './menuModel.ts'

/** Reads the store once and turns it into the menu model. Keeping the wiring
 *  out of the component leaves MenuBar to interaction and rendering only.
 *  `openAbout` is passed in because the About dialog is component state. */
export function useMenuBarModel({ openAbout }: { openAbout: () => void }): {
  menus: MenuDef[]
  preview: boolean
  demoMode: boolean
  toggleWorkspace: () => void
  publishSite: () => void
} {
  const { t } = useI18n()
  const io = useProjectIO()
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

  const preview = workspace === 'preview'
  const activePage = project.pages.find((page) => page.id === activePageId)
  const canDelete = Boolean(selectedId && activePage && selectedId !== activePage.root.id)
  const canClear = Boolean(activePage && activePage.root.children.length > 0)

  const menus = useMemo(
    () =>
      buildMenus({
        t,
        io: {
          importProject: () => io.importProject(),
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
        actions: {
          newProject: () => setProject(createProject()),
          loadDemo,
          downloadDemo: () => {
            const link = document.createElement('a')
            link.href = 'demo/qitma-demo.json'
            link.download = 'qitma-demo.json'
            link.click()
          },
          importProject: () => io.importProject(),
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
        },
      }),
    [
      activePageId,
      openAbout,
      activeWorkspaceId,
      addPage,
      applyWorkspace,
      canClear,
      canDelete,
      canRedo,
      canUndo,
      clearPage,
      demoMode,
      density,
      deleteSelected,
      duplicateSelected,
      gridOverlay,
      io,
      loadDemo,
      locale,
      panelFontScale,
      panels,
      preview,
      project,
      redo,
      removePage,
      resetLayout,
      saveCustomWorkspace,
      setActivePage,
      setDensity,
      setLeftTab,
      setLocale,
      setPanelFontScale,
      setPanelVisible,
      setProject,
      setRightTab,
      setShortcutsOpen,
      setTheme,
      setWorkspace,
      t,
      theme,
      timelineOpen,
      toggleGridOverlay,
      togglePanel,
      toggleTimeline,
      undo,
      workspacePresets,
    ],
  )

  return {
    menus,
    preview,
    demoMode,
    toggleWorkspace: () => setWorkspace(preview ? 'compose' : 'preview'),
    publishSite: () => void io.publishSite(),
  }
}
