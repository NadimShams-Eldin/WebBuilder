import {
  clampPanelFontScale,
  clampPanelWidth,
  cloneLayout,
  DEFAULT_LAYOUT,
  type Density,
  type EditorLayout,
  type LeftTab,
  type PanelId,
  type PanelWidths,
  type RightTab,
} from './layoutPrefs.ts'
import {
  CUSTOM_WORKSPACE_ID,
  findWorkspace,
  matchingWorkspaceId,
  saveWorkspacesPrefs,
  workspaceList,
} from './workspaces.ts'
import type { DropIntent } from './tree.ts'
import type { EditorState, EditorTheme, Locale, WorkspaceMode } from './store.ts'

type SetState = (patch: Partial<EditorState>) => void
type GetState = () => EditorState

export function layoutOf(state: EditorState): EditorLayout {
  return {
    panels: state.panels,
    widths: state.panelWidths,
    gridOverlay: state.gridOverlay,
    leftTab: state.leftTab,
    rightTab: state.rightTab,
    density: state.density,
    panelFontScale: state.panelFontScale,
  }
}

export type ChromeDeps = {
  persistLayout: (state: EditorState) => void
  persistChrome: (theme: EditorTheme, locale: Locale) => void
  resetCoalesce: () => void
  customWorkspace: { current: EditorLayout | null }
}

/** Modals, workspace mode, tabs, panels, layout, workspaces, timeline and theme. */
export function createChromeActions(set: SetState, get: GetState, deps: ChromeDeps) {
  return {
    setPaletteOpen: (paletteOpen: boolean) => set({ paletteOpen }),
    setShortcutsOpen: (shortcutsOpen: boolean) => set({ shortcutsOpen }),
    setPublishOpen: (publishOpen: boolean) => set({ publishOpen }),

    setWorkspace: (workspace: WorkspaceMode) => {
      deps.resetCoalesce()
      if (workspace === 'preview') {
        set({
          paletteOpen: false,
          shortcutsOpen: false,
          publishOpen: false,
          styleClipboard: null,
        })
        set({
          workspace,
          selectedId: null,
          dropPreview: null,
          lastInsertError: null,
          timelineOpen: false,
          playhead: 0,
        })
        return
      }
      set({ workspace })
    },

    setRightTab: (rightTab: RightTab) => {
      set({ rightTab })
      deps.persistLayout(get())
    },
    setLeftTab: (leftTab: LeftTab) => {
      set({ leftTab })
      deps.persistLayout(get())
    },
    setPanelVisible: (panel: PanelId, visible: boolean) => {
      set({ panels: { ...get().panels, [panel]: visible } })
      deps.persistLayout(get())
    },
    setPanelWidth: (panel: PanelId, width: number) => {
      const panelWidths: PanelWidths = { ...get().panelWidths, [panel]: clampPanelWidth(width) }
      set({ panelWidths })
      deps.persistLayout(get())
    },
    togglePanel: (panel: PanelId) => {
      const panels = get().panels
      set({ panels: { ...panels, [panel]: !panels[panel] } })
      deps.persistLayout(get())
    },
    setGridOverlay: (gridOverlay: boolean) => {
      set({ gridOverlay })
      deps.persistLayout(get())
    },
    toggleGridOverlay: () => {
      set({ gridOverlay: !get().gridOverlay })
      deps.persistLayout(get())
    },
    resetLayout: () => {
      const layout = cloneLayout(DEFAULT_LAYOUT)
      set({
        panels: layout.panels,
        panelWidths: layout.widths,
        gridOverlay: layout.gridOverlay,
        leftTab: layout.leftTab,
        rightTab: layout.rightTab,
        density: layout.density,
        panelFontScale: layout.panelFontScale,
        activeWorkspaceId: matchingWorkspaceId(layout, deps.customWorkspace.current) ?? 'design',
      })
      deps.persistLayout(get())
    },
    setDensity: (density: Density) => {
      set({ density })
      deps.persistLayout(get())
    },
    setPanelFontScale: (scale: number) => {
      set({ panelFontScale: clampPanelFontScale(scale) })
      deps.persistLayout(get())
    },
    applyWorkspace: (id: string) => {
      const preset = findWorkspace(id, deps.customWorkspace.current)
      if (!preset) return false
      const layout = cloneLayout(preset.layout)
      set({
        panels: layout.panels,
        panelWidths: layout.widths,
        gridOverlay: layout.gridOverlay,
        leftTab: layout.leftTab,
        rightTab: layout.rightTab,
        density: layout.density,
        panelFontScale: layout.panelFontScale,
        activeWorkspaceId: preset.id,
      })
      deps.persistLayout(get())
      saveWorkspacesPrefs({ activeId: preset.id, custom: deps.customWorkspace.current })
      return true
    },
    saveCustomWorkspace: () => {
      deps.customWorkspace.current = cloneLayout(layoutOf(get()))
      set({
        hasCustomWorkspace: true,
        activeWorkspaceId: CUSTOM_WORKSPACE_ID,
      })
      saveWorkspacesPrefs({ activeId: CUSTOM_WORKSPACE_ID, custom: deps.customWorkspace.current })
    },
    workspacePresets: () => workspaceList(deps.customWorkspace.current),

    setDropPreview: (dropPreview: DropIntent | null) => set({ dropPreview }),
    setTimelineOpen: (timelineOpen: boolean) =>
      set({ timelineOpen, playhead: timelineOpen ? get().playhead : 0 }),
    toggleTimeline: () => {
      const open = !get().timelineOpen
      set({ timelineOpen: open, playhead: open ? get().playhead : 0 })
    },
    setPlayhead: (seconds: number) => set({ playhead: Math.max(0, seconds) }),

    setTheme: (theme: EditorTheme) => {
      deps.persistChrome(theme, get().locale)
      set({ theme })
    },
    setLocale: (locale: Locale) => {
      deps.persistChrome(get().theme, locale)
      set({ locale })
    },
  }
}
