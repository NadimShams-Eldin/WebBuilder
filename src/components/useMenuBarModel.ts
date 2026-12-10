import { useMemo } from 'react'
import { useI18n } from '../editor/useI18n.ts'
import { buildMenuBarDeps } from './menuBarDeps.ts'
import { buildMenus, type MenuDef } from './menuModel.ts'
import { useProjectIO } from './useProjectIO.ts'
import { useMenuBarStore } from './useMenuBarStore.ts'

/** Reads the store once and turns it into the menu model. Keeping the wiring
 *  out of the component leaves MenuBar to interaction and rendering only: the
 *  subscriptions live in useMenuBarStore and the model assembly in
 *  buildMenuBarDeps. `openAbout` is passed in because the About dialog is
 *  component state. */
export function useMenuBarModel({ openAbout }: { openAbout: () => void }): {
  menus: MenuDef[]
  preview: boolean
  demoMode: boolean
  toggleWorkspace: () => void
  publishSite: () => void
} {
  const { t } = useI18n()
  const io = useProjectIO()
  const store = useMenuBarStore()

  const preview = store.workspace === 'preview'
  const activePage = store.project.pages.find((page) => page.id === store.activePageId)
  const canDelete = Boolean(
    store.selectedId && activePage && store.selectedId !== activePage.root.id,
  )
  const canClear = Boolean(activePage && activePage.root.children.length > 0)

  const menus = useMemo(
    () =>
      buildMenus(
        buildMenuBarDeps({
          ...store,
          t,
          io,
          openAbout,
          preview,
          canDelete,
          canClear,
        }),
      ),
    // the spread reads the whole store object, but the list below names every
    // field it carries: the object itself is rebuilt each render, so listing
    // it would re-memo on every render
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      store.undo,
      store.redo,
      store.canUndo,
      store.canRedo,
      store.duplicateSelected,
      store.deleteSelected,
      store.clearPage,
      store.loadDemo,
      store.project,
      store.setProject,
      store.selectedId,
      store.addPage,
      store.removePage,
      store.setActivePage,
      store.activePageId,
      store.theme,
      store.setTheme,
      store.locale,
      store.setLocale,
      store.panels,
      store.togglePanel,
      store.gridOverlay,
      store.toggleGridOverlay,
      store.timelineOpen,
      store.toggleTimeline,
      store.setLeftTab,
      store.setRightTab,
      store.setPanelVisible,
      store.resetLayout,
      store.workspace,
      store.setWorkspace,
      store.setShortcutsOpen,
      store.demoMode,
      store.density,
      store.panelFontScale,
      store.activeWorkspaceId,
      store.workspacePresets,
      store.applyWorkspace,
      store.saveCustomWorkspace,
      store.setDensity,
      store.setPanelFontScale,
      t,
      io,
      openAbout,
      preview,
      canDelete,
      canClear,
    ],
  )

  return {
    menus,
    preview,
    demoMode: store.demoMode,
    toggleWorkspace: () => store.setWorkspace(preview ? 'compose' : 'preview'),
    publishSite: () => void io.publishSite(),
  }
}
