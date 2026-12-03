import { useEditorStore } from '../editor/store.ts'
import { useI18n } from '../editor/useI18n.ts'
import type { PaletteDeps } from './paletteCommands.ts'
import { useProjectIO } from './useProjectIO.ts'

/** Reads everything the palette's command list needs from the store, so the
 *  dialog only wires state and rendering. */
export function usePaletteDeps(): PaletteDeps {
  const { t } = useI18n()
  const io = useProjectIO()
  const addBlock = useEditorStore((s) => s.addBlock)
  const addPage = useEditorStore((s) => s.addPage)
  const togglePanel = useEditorStore((s) => s.togglePanel)
  const toggleGridOverlay = useEditorStore((s) => s.toggleGridOverlay)
  const toggleTimeline = useEditorStore((s) => s.toggleTimeline)
  const setWorkspace = useEditorStore((s) => s.setWorkspace)
  const setZoom = useEditorStore((s) => s.setZoom)
  const applyWorkspace = useEditorStore((s) => s.applyWorkspace)
  const saveCustomWorkspace = useEditorStore((s) => s.saveCustomWorkspace)
  const workspacePresets = useEditorStore((s) => s.workspacePresets)
  const setDensity = useEditorStore((s) => s.setDensity)
  const project = useEditorStore((s) => s.project)
  const insertComponent = useEditorStore((s) => s.insertComponent)
  const insertAsset = useEditorStore((s) => s.insertAsset)
  const createComponentFromSelected = useEditorStore((s) => s.createComponentFromSelected)
  const setRightTab = useEditorStore((s) => s.setRightTab)
  const setLeftTab = useEditorStore((s) => s.setLeftTab)
  const setPanelVisible = useEditorStore((s) => s.setPanelVisible)

  return {
    t,
    project,
    workspacePresets,
    io,
    prompt: (message: string) => window.prompt(message),
    addBlock,
    addPage,
    applyWorkspace,
    createComponentFromSelected,
    insertAsset,
    insertComponent,
    saveCustomWorkspace,
    setDensity,
    setLeftTab,
    setPanelVisible,
    setRightTab,
    setWorkspace,
    setZoom,
    toggleGridOverlay,
    togglePanel,
    toggleTimeline,
  }
}
