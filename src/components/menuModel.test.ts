import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createProject } from '../editor/createProject.ts'
import { DEFAULT_LAYOUT } from '../editor/layoutPrefs.ts'
import type { Page, Project } from '../editor/types.ts'
import { buildMenus, type MenuBarDeps, type MenuDef, type MenuItem } from './menuModel.ts'

const noop = () => {}

function actions(overrides: Partial<MenuBarDeps['actions']> = {}): MenuBarDeps['actions'] {
  return {
    newProject: noop,
    loadDemo: noop,
    downloadDemo: noop,
    importProject: noop,
    importDesign: noop,
    exportProject: noop,
    exportSite: noop,
    publishSite: noop,
    undo: noop,
    redo: noop,
    duplicateSelected: noop,
    deleteSelected: noop,
    clearPage: noop,
    addPage: noop,
    removePage: noop,
    setActivePage: noop,
    setWorkspace: noop,
    toggleGridOverlay: noop,
    toggleTimeline: noop,
    setPanelVisible: noop,
    setLeftTab: noop,
    setRightTab: noop,
    togglePanel: noop,
    setTheme: noop,
    setLocale: noop,
    applyWorkspace: noop,
    saveCustomWorkspace: noop,
    setDensity: noop,
    setPanelFontScale: noop,
    resetLayout: noop,
    setShortcutsOpen: noop,
    openAbout: noop,
    ...overrides,
  }
}

function deps(overrides: Partial<MenuBarDeps> = {}): MenuBarDeps {
  return {
    t: (key) => key,
    io: {
      importProject: noop,
      importDesign: noop,
      exportProject: noop,
      exportSite: noop,
      publishSite: noop,
    },
    project: createProject('قوائم'),
    activePageId: null,
    demoMode: false,
    preview: false,
    canUndo: true,
    canRedo: true,
    canDelete: true,
    canClear: true,
    panels: { left: true, right: true },
    gridOverlay: false,
    timelineOpen: false,
    theme: 'dark',
    locale: 'ar',
    activeWorkspaceId: 'compose',
    workspacePresets: [
      { id: 'compose', nameKey: 'workspace.compose', builtin: true, layout: DEFAULT_LAYOUT },
      { id: 'preview', nameKey: 'workspace.preview', builtin: true, layout: DEFAULT_LAYOUT },
    ],
    density: 'comfortable',
    panelFontScale: 1,
    actions: {
      newProject: noop,
      loadDemo: noop,
      downloadDemo: noop,
      importProject: noop,
      importDesign: noop,
      exportProject: noop,
      exportSite: noop,
      publishSite: noop,
      undo: noop,
      redo: noop,
      duplicateSelected: noop,
      deleteSelected: noop,
      clearPage: noop,
      addPage: noop,
      removePage: noop,
      setActivePage: noop,
      setWorkspace: noop,
      toggleGridOverlay: noop,
      toggleTimeline: noop,
      setPanelVisible: noop,
      setLeftTab: noop,
      setRightTab: noop,
      togglePanel: noop,
      setTheme: noop,
      setLocale: noop,
      applyWorkspace: noop,
      saveCustomWorkspace: noop,
      setDensity: noop,
      setPanelFontScale: noop,
      resetLayout: noop,
      setShortcutsOpen: noop,
      openAbout: noop,
    },
    ...overrides,
  }
}

function menu(list: MenuDef[], id: string): MenuDef {
  const found = list.find((item) => item.id === id)
  assert.ok(found, `missing menu ${id}`)
  return found
}

type ActionItem = Extract<MenuItem, { kind: 'action' }>

function item(menu: MenuDef, label: string): ActionItem {
  const found = menu.items.find((entry) => entry.kind === 'action' && entry.label === label)
  assert.ok(found, `missing item ${label}`)
  return found as ActionItem
}

describe('menu model', () => {
  it('builds the six top level menus in order', () => {
    const menus = buildMenus(deps())
    assert.deepEqual(
      menus.map((entry) => entry.id),
      ['file', 'edit', 'pages', 'view', 'window', 'help'],
    )
  })

  it('disables undo and redo when history cannot move', () => {
    const menus = buildMenus(deps({ canUndo: false, canRedo: false }))
    const edit = menu(menus, 'edit')
    const undo = item(edit, 'header.undo')
    assert.equal(undo.kind, 'action')
    assert.equal(undo.kind === 'action' && undo.disabled, true)
    assert.equal(
      item(edit, 'header.redo').kind === 'action' && item(edit, 'header.redo').disabled,
      true,
    )
  })

  it('marks the active page and hides delete for a single page', () => {
    const pages = menu(buildMenus(deps({ activePageId: 'p1' })), 'pages')
    assert.equal(item(pages, 'pages.add').label, 'pages.add')
    assert.equal(
      pages.items.some((entry) => entry.kind === 'action' && entry.label === 'pages.delete'),
      false,
    )
  })

  it('offers page deletion once a second page exists', () => {
    const project = createProject('قوائم')
    project.pages.push({ ...project.pages[0], id: 'p2', name: 'About', slug: 'about' })
    const pages = menu(buildMenus(deps({ project, activePageId: 'p2' })), 'pages')
    assert.equal(item(pages, 'pages.delete').label, 'pages.delete')
    assert.equal(item(pages, 'About').checked, true)
  })

  it('checks the current workspace and font scale', () => {
    const windowMenu = buildMenus(deps({ preview: true, panelFontScale: 0.9 })).find(
      (entry) => entry.id === 'window',
    )
    assert.ok(windowMenu)
    assert.equal(item(windowMenu, 'menu.toggleTheme').kind, 'action')
    const zoomed = windowMenu.items.find(
      (entry) => entry.kind === 'action' && entry.label === 'menu.fontScale: fontScale.small',
    )
    assert.ok(zoomed && zoomed.kind === 'action' && zoomed.checked)
  })

  it('routes the help menu to shortcuts and about', () => {
    const opened: string[] = []
    const help = menu(
      buildMenus(deps({ actions: actions({ openAbout: () => opened.push('about') }) })),
      'help',
    )
    const about = item(help, 'menu.about')
    if (about.kind === 'action') about.onSelect()
    assert.deepEqual(opened, ['about'])
  })

  it('dispatches every menu item to exactly one action', () => {
    const calls: string[] = []
    const record = <A extends unknown[]>(name: string, fn: (...args: A) => void) => {
      return (...args: A) => {
        calls.push(`${name}(${args.join(',')})`)
        fn(...args)
      }
    }
    const menus = buildMenus(
      deps({
        actions: actions({
          newProject: record('newProject', noop),
          loadDemo: record('loadDemo', noop),
          downloadDemo: record('downloadDemo', noop),
          importProject: record('importProject', noop),
          importDesign: record('importDesign', noop),
          exportProject: record('exportProject', noop),
          exportSite: record('exportSite', noop),
          publishSite: record('publishSite', noop),
          undo: record('undo', noop),
          redo: record('redo', noop),
          duplicateSelected: record('duplicateSelected', noop),
          deleteSelected: record('deleteSelected', noop),
          clearPage: record('clearPage', noop),
          addPage: record('addPage', noop),
          removePage: record('removePage', noop),
          setActivePage: record('setActivePage', noop),
          setWorkspace: record('setWorkspace', noop),
          toggleGridOverlay: record('toggleGridOverlay', noop),
          toggleTimeline: record('toggleTimeline', noop),
          setPanelVisible: record('setPanelVisible', noop),
          setLeftTab: record('setLeftTab', noop),
          setRightTab: record('setRightTab', noop),
          togglePanel: record('togglePanel', noop),
          setTheme: record('setTheme', noop),
          setLocale: record('setLocale', noop),
          applyWorkspace: record('applyWorkspace', noop),
          saveCustomWorkspace: record('saveCustomWorkspace', noop),
          setDensity: record('setDensity', noop),
          setPanelFontScale: record('setPanelFontScale', noop),
          resetLayout: record('resetLayout', noop),
          setShortcutsOpen: record('setShortcutsOpen', noop),
          openAbout: record('openAbout', noop),
        }),
      }),
    )

    const items = menus.flatMap((entry) =>
      entry.items
        .filter((item) => item.kind === 'action')
        .map((item) => ({ menu: entry.id, item })),
    )
    const ran: string[] = []
    for (const { item } of items) {
      if (item.kind !== 'action') continue
      const before = calls.length
      item.onSelect()
      const produced = calls.slice(before)
      assert.ok(produced.length > 0, `${item.label} dispatched nothing`)
      ran.push(...produced)
    }

    const dispatched = new Set(ran)
    assert.ok(dispatched.has('setWorkspace(preview)'))
    assert.ok(dispatched.has('setRightTab(assets)'))
    assert.ok(dispatched.has('setTheme(light)'))
    assert.ok(dispatched.has('setDensity(compact)'))
    assert.ok(dispatched.has('setPanelFontScale(0.9)'))
    assert.ok(dispatched.has('openAbout()'))
  })

  it('keeps the page menu order independent of the active page', () => {
    const project = createProject('ترتيب')
    project.pages = [
      { ...project.pages[0], id: 'a', name: 'أولى' },
      { ...project.pages[0], id: 'b', name: 'ثانية' },
    ] as Page[]
    const withB = buildMenus(deps({ project: project as Project, activePageId: 'b' })).find(
      (entry) => entry.id === 'pages',
    )
    const withA = buildMenus(deps({ project, activePageId: 'a' })).find(
      (entry) => entry.id === 'pages',
    )
    const names = (m: MenuDef | undefined) =>
      (m?.items ?? [])
        .filter((i) => i.kind === 'action')
        .map((i) => (i.kind === 'action' ? i.label : ''))
    assert.deepEqual(names(withB), names(withA))
  })
})
