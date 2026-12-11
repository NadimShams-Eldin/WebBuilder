import type { CommandItem } from '../editor/commands.ts'
import type { Density, LeftTab, PanelId, RightTab } from '../editor/layoutPrefs.ts'
import type { WorkspaceMode } from '../editor/store.ts'
import type { WorkspacePreset } from '../editor/workspaces.ts'
import { NODE_TYPES, type Project } from '../editor/types.ts'

export type PaletteCommand = CommandItem & { run: () => void }

/** Everything the palette needs from the app. Keeping it as one object keeps
 *  the builder a pure function that can be tested without a store or a DOM. */
export type PaletteIO = {
  importProject: () => void
  importDesign: () => void
  exportProject: () => void
  exportSite: () => unknown
  publishSite: () => unknown
}

export type PaletteDeps = {
  t: (key: string) => string
  project: Project
  workspacePresets: () => WorkspacePreset[]
  io: PaletteIO
  prompt: (message: string) => string | null
  addBlock: (type: (typeof NODE_TYPES)[number]) => void
  addPage: () => void
  applyWorkspace: (id: string) => boolean
  createComponentFromSelected: (name: string) => boolean
  insertAsset: (assetId: string) => boolean
  insertComponent: (componentId: string) => boolean
  saveCustomWorkspace: () => void
  setDensity: (density: Density) => void
  setLeftTab: (tab: LeftTab) => void
  setPanelVisible: (panel: PanelId, visible: boolean) => void
  setRightTab: (tab: RightTab) => void
  setWorkspace: (workspace: WorkspaceMode) => void
  setZoom: (zoom: number) => void
  toggleGridOverlay: () => void
  togglePanel: (panel: PanelId) => void
  toggleTimeline: () => void
}

function insertCommands(deps: PaletteDeps): PaletteCommand[] {
  return NODE_TYPES.map((type) => ({
    id: `insert:${type}`,
    label: deps.t(`block.${type}`),
    group: deps.t('palette.group.insert'),
    keywords: [type],
    run: () => deps.addBlock(type),
  }))
}

function viewCommands(deps: PaletteDeps): PaletteCommand[] {
  return [
    {
      id: 'view:preview',
      label: deps.t('menu.preview'),
      group: deps.t('palette.group.view'),
      keywords: ['preview', 'معاينة'],
      run: () => deps.setWorkspace('preview'),
    },
    {
      id: 'view:left',
      label: deps.t('command.toggleLeft'),
      group: deps.t('palette.group.view'),
      keywords: ['panel', 'properties', 'style'],
      run: () => deps.togglePanel('left'),
    },
    {
      id: 'view:right',
      label: deps.t('command.toggleRight'),
      group: deps.t('palette.group.view'),
      keywords: ['panel', 'blocks', 'outline'],
      run: () => deps.togglePanel('right'),
    },
    {
      id: 'view:grid',
      label: deps.t('command.toggleGrid'),
      group: deps.t('palette.group.view'),
      keywords: ['grid', 'overlay', 'guides'],
      run: () => deps.toggleGridOverlay(),
    },
    {
      id: 'view:timeline',
      label: deps.t('command.toggleTimeline'),
      group: deps.t('palette.group.view'),
      keywords: ['timeline', 'animation', 'motion', 'خط', 'حركة'],
      run: () => deps.toggleTimeline(),
    },
    {
      id: 'view:interactions',
      label: deps.t('command.openInteractions'),
      group: deps.t('palette.group.view'),
      keywords: ['interactions', 'event', 'click', 'hover', 'تفاعل'],
      run: () => {
        deps.setPanelVisible('left', true)
        deps.setLeftTab('interactions')
      },
    },
    {
      id: 'view:assets',
      label: deps.t('command.openAssets'),
      group: deps.t('palette.group.view'),
      keywords: ['assets', 'images', 'library', 'أصول'],
      run: () => {
        deps.setPanelVisible('right', true)
        deps.setRightTab('assets')
      },
    },
    {
      id: 'view:zoom-reset',
      label: deps.t('command.resetZoom'),
      group: deps.t('palette.group.view'),
      shortcut: 'Ctrl+0',
      keywords: ['zoom', 'reset'],
      run: () => deps.setZoom(1),
    },
  ]
}

function pageCommands(deps: PaletteDeps): PaletteCommand[] {
  return [
    {
      id: 'page:add',
      label: deps.t('command.addPage'),
      group: deps.t('palette.group.page'),
      keywords: ['page', 'new'],
      run: () => deps.addPage(),
    },
  ]
}

function projectCommands(deps: PaletteDeps): PaletteCommand[] {
  return [
    {
      id: 'project:import',
      label: deps.t('command.import'),
      group: deps.t('palette.group.project'),
      keywords: ['import', 'json'],
      run: () => deps.io.importProject(),
    },
    {
      id: 'project:export',
      label: deps.t('command.export'),
      group: deps.t('palette.group.project'),
      keywords: ['export', 'json', 'download'],
      run: () => deps.io.exportProject(),
    },
    {
      id: 'project:export-site',
      label: deps.t('command.exportSite'),
      group: deps.t('palette.group.project'),
      keywords: ['export', 'zip', 'site', 'html'],
      run: () => void deps.io.exportSite(),
    },
    {
      id: 'project:publish',
      label: deps.t('command.publish'),
      group: deps.t('palette.group.project'),
      keywords: ['publish', 'share', 'link', 'نشر'],
      run: () => void deps.io.publishSite(),
    },
  ]
}

function workspaceCommands(deps: PaletteDeps): PaletteCommand[] {
  return [
    ...deps.workspacePresets().map((preset) => ({
      id: `workspace:${preset.id}`,
      label: deps.t(preset.nameKey),
      group: deps.t('palette.group.workspace'),
      keywords: ['workspace', 'layout', 'مساحة'],
      run: () => {
        deps.applyWorkspace(preset.id)
      },
    })),
    {
      id: 'workspace:save',
      label: deps.t('menu.saveWorkspace'),
      group: deps.t('palette.group.workspace'),
      keywords: ['workspace', 'save', 'layout', 'حفظ'],
      run: () => deps.saveCustomWorkspace(),
    },
    {
      id: 'workspace:density-compact',
      label: `${deps.t('menu.density')}: ${deps.t('density.compact')}`,
      group: deps.t('palette.group.workspace'),
      keywords: ['density', 'compact', 'كثافة'],
      run: () => deps.setDensity('compact'),
    },
    {
      id: 'workspace:density-comfortable',
      label: `${deps.t('menu.density')}: ${deps.t('density.comfortable')}`,
      group: deps.t('palette.group.workspace'),
      keywords: ['density', 'comfortable', 'كثافة'],
      run: () => deps.setDensity('comfortable'),
    },
  ]
}

function componentCommands(deps: PaletteDeps): PaletteCommand[] {
  return [
    {
      id: 'component:save',
      label: deps.t('comp.save'),
      group: deps.t('palette.group.components'),
      keywords: ['component', 'save', 'مكوّن'],
      run: () => {
        const name = deps.prompt(deps.t('comp.promptName'))
        if (name === null) return
        if (deps.createComponentFromSelected(name)) deps.setRightTab('components')
      },
    },
    ...deps.project.components.map((component) => ({
      id: `component:insert:${component.id}`,
      label: `${deps.t('comp.insert')}: ${component.name}`,
      group: deps.t('palette.group.components'),
      keywords: ['component', 'insert', component.name, 'مكوّن'],
      run: () => {
        deps.insertComponent(component.id)
      },
    })),
  ]
}

function assetCommands(deps: PaletteDeps): PaletteCommand[] {
  return deps.project.assets.map((asset) => ({
    id: `asset:insert:${asset.id}`,
    label: `${deps.t('assets.insert')}: ${asset.name}`,
    group: deps.t('palette.group.assets'),
    keywords: ['asset', 'image', asset.name, 'أصل'],
    run: () => {
      deps.insertAsset(asset.id)
    },
  }))
}

/** Builds the full command list, wrapping every run so the palette closes. */
export function buildPaletteCommands(deps: PaletteDeps, onClose: () => void): PaletteCommand[] {
  return [
    ...insertCommands(deps),
    ...viewCommands(deps),
    ...pageCommands(deps),
    ...projectCommands(deps),
    ...workspaceCommands(deps),
    ...componentCommands(deps),
    ...assetCommands(deps),
  ].map((command) => ({ ...command, run: () => (command.run(), onClose()) }))
}
