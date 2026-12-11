import type { Density, LeftTab, PanelId, RightTab } from '../editor/layoutPrefs.ts'
import type { WorkspaceMode } from '../editor/store.ts'
import type { WorkspacePreset } from '../editor/workspaces.ts'
import type { Page, Project } from '../editor/types.ts'
import type { PaletteIO } from './paletteCommands.ts'

export type MenuItem =
  | { kind: 'action'; label: string; onSelect: () => void; disabled?: boolean; checked?: boolean }
  | { kind: 'separator' }

export type MenuDef = { id: string; label: string; items: MenuItem[] }

const FONT_SCALES = [
  ['small', 0.9],
  ['medium', 1],
  ['large', 1.1],
] as const

/** Everything the menu bar reads from the store. A single object keeps
 *  buildMenus pure: the menu model can be tested without React. */
export type MenuBarDeps = {
  t: (key: string) => string
  io: PaletteIO
  project: Project
  activePageId: string | null
  demoMode: boolean
  preview: boolean
  canUndo: boolean
  canRedo: boolean
  canDelete: boolean
  canClear: boolean
  panels: { left: boolean; right: boolean }
  gridOverlay: boolean
  timelineOpen: boolean
  theme: 'light' | 'dark'
  locale: 'ar' | 'en'
  activeWorkspaceId: string
  workspacePresets: WorkspacePreset[]
  density: Density
  panelFontScale: number
  actions: {
    newProject: () => void
    loadDemo: () => void
    downloadDemo: () => void
    importProject: () => void
    importDesign: () => void
    exportProject: () => void
    exportSite: () => void
    publishSite: () => void
    undo: () => void
    redo: () => void
    duplicateSelected: () => void
    deleteSelected: () => void
    clearPage: () => void
    addPage: () => void
    removePage: (id: string | undefined) => void
    setActivePage: (id: string) => void
    setWorkspace: (workspace: WorkspaceMode) => void
    toggleGridOverlay: () => void
    toggleTimeline: () => void
    setPanelVisible: (panel: PanelId, visible: boolean) => void
    setLeftTab: (tab: LeftTab) => void
    setRightTab: (tab: RightTab) => void
    togglePanel: (panel: PanelId) => void
    setTheme: (theme: 'light' | 'dark') => void
    setLocale: (locale: 'ar' | 'en') => void
    applyWorkspace: (id: string) => void
    saveCustomWorkspace: () => void
    setDensity: (density: Density) => void
    setPanelFontScale: (scale: number) => void
    resetLayout: () => void
    setShortcutsOpen: (open: boolean) => void
    openAbout: () => void
  }
}

function fileMenu(deps: MenuBarDeps): MenuDef {
  const { t, actions } = deps
  return {
    id: 'file',
    label: t('menu.file'),
    items: [
      { kind: 'action', label: t('menu.new'), onSelect: actions.newProject },
      { kind: 'action', label: t('tools.demo'), onSelect: actions.loadDemo },
      { kind: 'action', label: t('tools.demoDownload'), onSelect: actions.downloadDemo },
      { kind: 'separator' },
      { kind: 'action', label: t('project.import'), onSelect: actions.importProject },
      { kind: 'action', label: t('adobe.importDesign'), onSelect: actions.importDesign },
      { kind: 'action', label: t('project.export'), onSelect: actions.exportProject },
      { kind: 'action', label: t('project.exportSite'), onSelect: actions.exportSite },
      { kind: 'action', label: t('project.publish'), onSelect: actions.publishSite },
    ],
  }
}

function editMenu(deps: MenuBarDeps): MenuDef {
  const { t, actions } = deps
  return {
    id: 'edit',
    label: t('menu.edit'),
    items: [
      { kind: 'action', label: t('header.undo'), onSelect: actions.undo, disabled: !deps.canUndo },
      {
        kind: 'action',
        label: t('header.redo'),
        onSelect: actions.redo,
        disabled: !deps.canRedo,
      },
      { kind: 'separator' },
      {
        kind: 'action',
        label: t('tools.duplicate'),
        onSelect: actions.duplicateSelected,
        disabled: !deps.canDelete,
      },
      {
        kind: 'action',
        label: t('tools.delete'),
        onSelect: actions.deleteSelected,
        disabled: !deps.canDelete,
      },
      {
        kind: 'action',
        label: t('tools.clear'),
        onSelect: actions.clearPage,
        disabled: !deps.canClear,
      },
    ],
  }
}

function pagesMenu(deps: MenuBarDeps): MenuDef {
  const { t, project, activePageId, actions } = deps
  const pageItems: MenuItem[] = project.pages.map<MenuItem>((page: Page) => ({
    kind: 'action',
    label: page.name,
    onSelect: () => actions.setActivePage(page.id),
    checked: page.id === activePageId,
  }))
  return {
    id: 'pages',
    label: t('menu.pages'),
    items: [
      { kind: 'action', label: t('pages.add'), onSelect: actions.addPage },
      { kind: 'separator' },
      ...pageItems,
      ...(project.pages.length > 1
        ? ([
            { kind: 'separator' },
            {
              kind: 'action',
              label: t('pages.delete'),
              onSelect: () => actions.removePage(activePageId ?? undefined),
            },
          ] as MenuItem[])
        : []),
    ],
  }
}

function viewMenu(deps: MenuBarDeps): MenuDef {
  const { t, actions, preview } = deps
  return {
    id: 'view',
    label: t('menu.view'),
    items: [
      {
        kind: 'action',
        label: t('menu.preview'),
        onSelect: () => actions.setWorkspace('preview'),
        checked: preview,
      },
      {
        kind: 'action',
        label: t('menu.compose'),
        onSelect: () => actions.setWorkspace('compose'),
        checked: !preview,
      },
      { kind: 'separator' },
      {
        kind: 'action',
        label: t('menu.gridOverlay'),
        onSelect: actions.toggleGridOverlay,
        checked: deps.gridOverlay,
      },
      {
        kind: 'action',
        label: t('tl.open'),
        onSelect: actions.toggleTimeline,
        checked: deps.timelineOpen,
      },
      {
        kind: 'action',
        label: t('command.openInteractions'),
        onSelect: () => {
          actions.setPanelVisible('left', true)
          actions.setLeftTab('interactions')
        },
      },
      {
        kind: 'action',
        label: t('command.openAssets'),
        onSelect: () => {
          actions.setPanelVisible('right', true)
          actions.setRightTab('assets')
        },
      },
    ],
  }
}

function windowMenu(deps: MenuBarDeps): MenuDef {
  const { t, actions } = deps
  return {
    id: 'window',
    label: t('menu.window'),
    items: [
      {
        kind: 'action',
        label: t('menu.panelLeft'),
        onSelect: () => actions.togglePanel('left'),
        checked: deps.panels.left,
      },
      {
        kind: 'action',
        label: t('menu.panelRight'),
        onSelect: () => actions.togglePanel('right'),
        checked: deps.panels.right,
      },
      { kind: 'separator' },
      {
        kind: 'action',
        label: t('menu.toggleTheme'),
        onSelect: () => actions.setTheme(deps.theme === 'dark' ? 'light' : 'dark'),
      },
      {
        kind: 'action',
        label: t('menu.toggleLocale'),
        onSelect: () => actions.setLocale(deps.locale === 'ar' ? 'en' : 'ar'),
      },
      { kind: 'separator' },
      ...deps.workspacePresets.map<MenuItem>((preset) => ({
        kind: 'action',
        label: t(preset.nameKey),
        onSelect: () => actions.applyWorkspace(preset.id),
        checked: deps.activeWorkspaceId === preset.id,
      })),
      { kind: 'action', label: t('menu.saveWorkspace'), onSelect: actions.saveCustomWorkspace },
      { kind: 'separator' },
      {
        kind: 'action',
        label: `${t('menu.density')}: ${t('density.comfortable')}`,
        onSelect: () => actions.setDensity('comfortable'),
        checked: deps.density === 'comfortable',
      },
      {
        kind: 'action',
        label: `${t('menu.density')}: ${t('density.compact')}`,
        onSelect: () => actions.setDensity('compact'),
        checked: deps.density === 'compact',
      },
      { kind: 'separator' },
      ...FONT_SCALES.map<MenuItem>(([key, scale]) => ({
        kind: 'action',
        label: `${t('menu.fontScale')}: ${t(`fontScale.${key}`)}`,
        onSelect: () => actions.setPanelFontScale(scale),
        checked: deps.panelFontScale === scale,
      })),
      { kind: 'action', label: t('menu.resetLayout'), onSelect: actions.resetLayout },
    ],
  }
}

function helpMenu(deps: MenuBarDeps): MenuDef {
  const { t, actions } = deps
  return {
    id: 'help',
    label: t('menu.help'),
    items: [
      {
        kind: 'action',
        label: t('menu.shortcuts'),
        onSelect: () => actions.setShortcutsOpen(true),
      },
      { kind: 'action', label: t('menu.about'), onSelect: actions.openAbout },
    ],
  }
}

/** Builds the whole menu bar model. Pure: the component only renders it. */
export function buildMenus(deps: MenuBarDeps): MenuDef[] {
  return [
    fileMenu(deps),
    editMenu(deps),
    pagesMenu(deps),
    viewMenu(deps),
    windowMenu(deps),
    helpMenu(deps),
  ]
}
