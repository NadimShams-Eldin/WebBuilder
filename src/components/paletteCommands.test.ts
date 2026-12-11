import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { addAssetToProject } from '../editor/assets.ts'
import { createProject } from '../editor/createProject.ts'
import { DEFAULT_LAYOUT } from '../editor/layoutPrefs.ts'
import { NODE_TYPES } from '../editor/types.ts'
import { buildPaletteCommands, type PaletteDeps } from './paletteCommands.ts'

function deps(overrides: Partial<PaletteDeps> = {}): PaletteDeps {
  const project = overrides.project ?? createProject('أوامر')
  return {
    t: (key) => key,
    project,
    workspacePresets: () =>
      ['compose', 'preview'].map((id) => ({
        id,
        nameKey: `workspace.${id}`,
        builtin: true,
        layout: DEFAULT_LAYOUT,
      })),
    io: {
      importProject: () => {},
      importDesign: () => {},
      exportProject: () => {},
      exportSite: () => {},
      publishSite: () => {},
    },
    prompt: () => null,
    addBlock: () => {},
    addPage: () => {},
    applyWorkspace: () => true,
    createComponentFromSelected: () => true,
    insertAsset: () => true,
    insertComponent: () => true,
    saveCustomWorkspace: () => {},
    setDensity: () => {},
    setLeftTab: () => {},
    setPanelVisible: () => {},
    setRightTab: () => {},
    setWorkspace: () => {},
    setZoom: () => {},
    toggleGridOverlay: () => {},
    togglePanel: () => {},
    toggleTimeline: () => {},
    ...overrides,
  }
}

function byId(list: ReturnType<typeof buildPaletteCommands>, id: string) {
  const found = list.find((command) => command.id === id)
  assert.ok(found, `missing command ${id}`)
  return found
}

describe('palette commands', () => {
  it('offers one insert command per block type', () => {
    const commands = buildPaletteCommands(deps(), () => {})
    for (const type of NODE_TYPES) {
      assert.ok(
        commands.some((command) => command.id === `insert:${type}`),
        `missing ${type}`,
      )
    }
    assert.ok(commands.length > NODE_TYPES.length)
  })

  it('runs the action and closes the palette afterwards', () => {
    const added: string[] = []
    const closed: string[] = []
    const commands = buildPaletteCommands(deps({ addBlock: (type) => added.push(type) }), () =>
      closed.push('closed'),
    )
    byId(commands, 'insert:heading').run()
    assert.deepEqual(added, ['heading'])
    assert.deepEqual(closed, ['closed'])
  })

  it('reveals and resets zoom through view commands', () => {
    const zooms: number[] = []
    const commands = buildPaletteCommands(deps({ setZoom: (zoom) => zooms.push(zoom) }), () => {})
    assert.equal(byId(commands, 'view:zoom-reset').shortcut, 'Ctrl+0')
    byId(commands, 'view:zoom-reset').run()
    assert.deepEqual(zooms, [1])
  })

  it('creates a component only when a name is given', () => {
    const prompts: string[] = []
    const created: string[] = []
    const tabs: string[] = []
    const base = {
      prompt: (message: string) => {
        prompts.push(message)
        return null
      },
      createComponentFromSelected: (name: string) => {
        created.push(name)
        return true
      },
      setRightTab: (tab: string) => tabs.push(tab),
    }
    const cancelled = buildPaletteCommands(deps(base), () => {})
    byId(cancelled, 'component:save').run()
    assert.equal(created.length, 0)

    const named = buildPaletteCommands(
      deps({ ...base, prompt: (message: string) => (prompts.push(message), 'بطاقة') }),
      () => {},
    )
    byId(named, 'component:save').run()
    assert.deepEqual(created, ['بطاقة'])
    assert.deepEqual(tabs, ['components'])
    assert.equal(prompts.length, 2)
  })

  it('lists a command per component and per asset', () => {
    const project = addAssetToProject(createProject('أصول'), {
      id: 'a1',
      name: 'logo.png',
      mimeType: 'image/png',
      src: 'data:image/png;base64,xx',
    })
    const inserted: string[] = []
    const commands = buildPaletteCommands(
      deps({
        project: {
          ...project,
          components: [{ id: 'c1', name: 'بطاقة', root: project.pages[0].root }],
        },
        insertAsset: (assetId) => {
          inserted.push(assetId)
          return true
        },
      }),
      () => {},
    )
    byId(commands, 'asset:insert:a1').run()
    assert.deepEqual(inserted, ['a1'])
    assert.ok(commands.some((command) => command.id === 'component:insert:c1'))
  })

  it('derives workspace commands from the presets', () => {
    const applied: string[] = []
    const commands = buildPaletteCommands(
      deps({
        applyWorkspace: (id) => {
          applied.push(id)
          return true
        },
      }),
      () => {},
    )
    byId(commands, 'workspace:preview').run()
    assert.deepEqual(applied, ['preview'])
    assert.equal(byId(commands, 'workspace:save').label, 'menu.saveWorkspace')
  })

  it('routes project import and export through the io port', () => {
    const calls: string[] = []
    const io = {
      importProject: () => calls.push('import'),
      importDesign: () => calls.push('importDesign'),
      exportProject: () => calls.push('export'),
      exportSite: () => calls.push('site'),
      publishSite: () => calls.push('publish'),
    }
    const commands = buildPaletteCommands(deps({ io }), () => {})
    byId(commands, 'project:import').run()
    byId(commands, 'project:export').run()
    byId(commands, 'project:export-site').run()
    byId(commands, 'project:publish').run()
    assert.deepEqual(calls, ['import', 'export', 'site', 'publish'])
  })

  it('dispatches every remaining command without throwing', () => {
    const calls: string[] = []
    const richProject = addAssetToProject(createProject('ثري'), {
      id: 'a1',
      name: 'logo.png',
      mimeType: 'image/png',
      src: 'data:image/png;base64,xx',
    })
    richProject.components = [{ id: 'c1', name: 'بطاقة', root: richProject.pages[0].root }]
    const record =
      <A extends unknown[], R>(name: string, fn: (...args: A) => R) =>
      (...args: A): R => {
        calls.push(`${name}(${args.join(',')})`)
        return fn(...args)
      }
    const commands = buildPaletteCommands(
      deps({
        project: richProject,
        addBlock: record('addBlock', () => {}),
        addPage: record('addPage', () => {}),
        togglePanel: record('togglePanel', () => {}),
        toggleGridOverlay: record('toggleGridOverlay', () => {}),
        toggleTimeline: record('toggleTimeline', () => {}),
        setWorkspace: record('setWorkspace', () => {}),
        setZoom: record('setZoom', () => {}),
        setPanelVisible: record('setPanelVisible', () => {}),
        setLeftTab: record('setLeftTab', () => {}),
        setRightTab: record('setRightTab', () => {}),
        applyWorkspace: record('applyWorkspace', () => true),
        saveCustomWorkspace: record('saveCustomWorkspace', () => {}),
        setDensity: record('setDensity', () => {}),
        createComponentFromSelected: record('createComponentFromSelected', () => true),
        insertComponent: record('insertComponent', () => true),
        insertAsset: record('insertAsset', () => true),
        io: {
          importProject: record('import', () => {}),
          importDesign: record('importDesign', () => {}),
          exportProject: record('export', () => {}),
          exportSite: record('site', () => {}),
          publishSite: record('publish', () => {}),
        },
      }),
      () => {},
    )
    for (const command of commands) command.run()
    const dispatched = new Set(calls)
    for (const expected of [
      'addPage()',
      'togglePanel(left)',
      'togglePanel(right)',
      'setDensity(compact)',
    ]) {
      assert.ok(dispatched.has(expected), `missing ${expected}`)
    }
    assert.ok([...dispatched].some((entry) => entry.startsWith('setWorkspace(')))
    assert.ok([...dispatched].some((entry) => entry.startsWith('setZoom(')))
    assert.ok([...dispatched].some((entry) => entry.startsWith('setLeftTab(')))
    assert.ok([...dispatched].some((entry) => entry.startsWith('setRightTab(')))
    assert.ok([...dispatched].some((entry) => entry.startsWith('applyWorkspace(')))
    assert.ok([...dispatched].some((entry) => entry.startsWith('insertAsset(')))
    assert.ok([...dispatched].some((entry) => entry.startsWith('addBlock(')))
  })
})
