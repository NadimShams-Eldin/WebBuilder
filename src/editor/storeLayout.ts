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
import { matchingWorkspaceId, saveWorkspacesPrefs, workspaceList } from './workspaces.ts'
import { CUSTOM_WORKSPACE_ID, findWorkspace } from './workspaces.ts'
import type { EditorState } from './store.ts'
import type { ChromeDeps } from './storeChrome.ts'

type SetState = (patch: Partial<EditorState>) => void
type GetState = () => EditorState

/** The layout half of the store's state, as the workspaces persist it. */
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

/** What the layout actions need from the chrome factory's deps. */
export type LayoutDeps = Pick<ChromeDeps, 'persistLayout' | 'customWorkspace'>

/** The layout actions: tabs, panel visibility and size, density, font scale,
 *  and the workspace presets. Split out of storeChrome so that factory keeps
 *  its modals, workspace mode, timeline and theme in one short function. */
export function createLayoutActions(set: SetState, get: GetState, deps: LayoutDeps) {
  /** Applies a whole layout, naming the workspace it belongs to. Declared
   *  inside the factory so it can read deps.customWorkspace without taking it
   *  as another parameter. */
  const applyLayout = (layout: EditorLayout, workspaceId: string) => {
    set({
      panels: layout.panels,
      panelWidths: layout.widths,
      gridOverlay: layout.gridOverlay,
      leftTab: layout.leftTab,
      rightTab: layout.rightTab,
      density: layout.density,
      panelFontScale: layout.panelFontScale,
      activeWorkspaceId: workspaceId,
    })
  }

  /** Every layout write persists, so the caller never decides. */
  const persist = () => deps.persistLayout(get())

  return {
    setRightTab: (rightTab: RightTab) => {
      set({ rightTab })
      persist()
    },
    setLeftTab: (leftTab: LeftTab) => {
      set({ leftTab })
      persist()
    },
    setPanelVisible: (panel: PanelId, visible: boolean) => {
      set({ panels: { ...get().panels, [panel]: visible } })
      persist()
    },
    setPanelWidth: (panel: PanelId, width: number) => {
      const panelWidths: PanelWidths = { ...get().panelWidths, [panel]: clampPanelWidth(width) }
      set({ panelWidths })
      persist()
    },
    togglePanel: (panel: PanelId) => {
      const panels = get().panels
      set({ panels: { ...panels, [panel]: !panels[panel] } })
      persist()
    },
    setGridOverlay: (gridOverlay: boolean) => {
      set({ gridOverlay })
      persist()
    },
    toggleGridOverlay: () => {
      set({ gridOverlay: !get().gridOverlay })
      persist()
    },
    resetLayout: () => {
      const layout = cloneLayout(DEFAULT_LAYOUT)
      applyLayout(layout, matchingWorkspaceId(layout, deps.customWorkspace.current) ?? 'design')
      persist()
    },
    setDensity: (density: Density) => {
      set({ density })
      persist()
    },
    setPanelFontScale: (scale: number) => {
      set({ panelFontScale: clampPanelFontScale(scale) })
      persist()
    },
    applyWorkspace: (id: string) => {
      const preset = findWorkspace(id, deps.customWorkspace.current)
      if (!preset) return false
      applyLayout(cloneLayout(preset.layout), preset.id)
      persist()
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
  }
}
