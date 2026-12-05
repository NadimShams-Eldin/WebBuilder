import assert from 'node:assert/strict'
import { beforeEach, describe, it } from 'node:test'
import { createProject } from './createProject.ts'
import { createNode } from './createNode.ts'
import { useEditorStore } from './store.ts'
import type { EditorState } from './store.ts'
import { findNode } from './tree.ts'

type Store = ReturnType<typeof useEditorStore.getState>

function store(): Store {
  return useEditorStore.getState()
}

function reset(patch: Partial<EditorState> = {}): void {
  const project = createProject('اختبار')
  useEditorStore.setState({
    project,
    projectTrusted: true,
    selectedId: null,
    activePageId: project.pages[0]?.id ?? null,
    paletteOpen: false,
    shortcutsOpen: false,
    publishOpen: false,
    lastInsertError: null,
    dropPreview: null,
    timelineOpen: false,
    styleClipboard: null,
    workspace: 'compose',
    ...patch,
  })
}

describe('editor store: project mutations', () => {
  beforeEach(() => reset())

  it('adds a block into the selected container', () => {
    const project = store().project
    const containerId = project.pages[0].root.id
    useEditorStore.setState({ selectedId: containerId })
    assert.equal(store().addBlock('heading'), true)
    const added = store().project.pages[0].root.children.at(-1)
    assert.equal(added?.type, 'heading')
  })

  it('inserts a sibling after a leaf selection', () => {
    const project = store().project
    const heading = createNode('heading', 'h1')
    useEditorStore.setState({
      project: {
        ...project,
        pages: [{ ...project.pages[0], root: { ...project.pages[0].root, children: [heading] } }],
      },
      selectedId: heading.id,
    })
    assert.equal(store().addBlock('text'), true)
    const children = store().project.pages[0].root.children
    assert.equal(children.length, 2)
    assert.equal(children[0].type, 'heading')
    assert.equal(children[1].type, 'text')
  })

  it('refuses a stale selection instead of inserting at the root', () => {
    useEditorStore.setState({ selectedId: 'gone-from-another-page' })
    assert.equal(store().addBlock('text'), false)
  })

  it('selects the parent of the deepest node after a multi delete', () => {
    const project = store().project
    const outer = createNode('container', 'outer')
    const inner = createNode('container', 'inner')
    const leaf = createNode('text', 'leaf')
    const root = {
      ...project.pages[0].root,
      children: [{ ...outer, children: [{ ...inner, children: [leaf] }] }],
    }
    useEditorStore.setState({
      project: { ...project, pages: [{ ...project.pages[0], root }] },
      selectedId: leaf.id,
    })
    assert.equal(store().deleteSelected(), true)
    assert.equal(store().selectedId, inner.id)
    assert.equal(findNode(store().project.pages[0].root, leaf.id), null)
  })

  it('patches a node and undoes the patch', () => {
    const project = store().project
    const heading = createNode('heading', 'h1')
    const root = { ...project.pages[0].root, children: [heading] }
    useEditorStore.setState({
      project: { ...project, pages: [{ ...project.pages[0], root }] },
      selectedId: heading.id,
    })
    store().updateSelected({ props: { text: 'عنوان جديد' } })
    assert.equal(findNode(store().project.pages[0].root, heading.id)?.props.text, 'عنوان جديد')
    assert.equal(store().undo(), true)
    assert.equal(findNode(store().project.pages[0].root, heading.id)?.props.text, 'عنوان')
    assert.equal(store().redo(), true)
    assert.equal(findNode(store().project.pages[0].root, heading.id)?.props.text, 'عنوان جديد')
  })

  it('copies and pastes a style between nodes', () => {
    const project = store().project
    const [first, second] = [createNode('text', 'a'), createNode('text', 'b')]
    first.style = { color: '#ff0000', fontSize: '2rem' }
    const root = { ...project.pages[0].root, children: [first, second] }
    useEditorStore.setState({
      project: { ...project, pages: [{ ...project.pages[0], root }] },
      selectedId: first.id,
    })
    assert.equal(store().copySelectedStyle(), true)
    useEditorStore.setState({ selectedId: second.id })
    assert.equal(store().pasteStyleToSelected(), true)
    const pasted = findNode(store().project.pages[0].root, second.id)?.style ?? {}
    assert.equal(pasted.color, '#ff0000')
    assert.equal(pasted.fontSize, '2rem')
  })
})

describe('editor store: pages', () => {
  beforeEach(() => reset())

  it('adds, renames and refuses to delete the last page', () => {
    assert.equal(store().addPage('الأصول'), true)
    const pages = store().project.pages
    assert.equal(pages.length, 2)
    const added = pages[1]
    assert.equal(store().renamePage(added.id, 'المزايا'), true)
    assert.equal(store().project.pages[1].name, 'المزايا')
    assert.equal(store().removePage(added.id), true)
    assert.equal(store().project.pages.length, 1)
    assert.equal(store().removePage(), false)
  })

  it('clears the selection when switching pages', () => {
    assert.equal(store().addPage('الأصول'), true)
    useEditorStore.setState({ selectedId: store().project.pages[0].root.id })
    store().setActivePage(store().project.pages[1].id)
    assert.equal(store().selectedId, null)
  })
})

describe('editor store: trust boundary', () => {
  beforeEach(() => reset())

  it('marks imported projects untrusted and sanitizes hostile ids', () => {
    const raw = JSON.stringify({
      id: 'prj-x',
      name: 'مشروع',
      theme: { direction: 'rtl' },
      pages: [
        {
          id: 'x" onmouseover="alert(1)',
          name: 'رئيسية',
          slug: 'index',
          root: {
            id: 'x" onmouseover="alert(1)',
            type: 'container',
            name: 'root',
            props: {},
            style: {},
            animation: null,
            interactions: [],
            children: [],
          },
        },
      ],
      assets: [],
      components: [],
    })
    assert.equal(store().importProjectJson(raw), true)
    assert.equal(store().projectTrusted, false)
    const id = store().project.pages[0].root.id
    assert.equal(id.includes('onmouseover'), false)
  })

  it('marks locally created projects trusted', () => {
    store().setProject(createProject('محلي'))
    assert.equal(store().projectTrusted, true)
    assert.equal(store().loadDemo(), undefined)
    assert.equal(store().projectTrusted, true)
  })

  it('reports an import error without touching the project', () => {
    const before = store().project
    assert.equal(store().importProjectJson('{'), false)
    assert.equal(store().project, before)
    assert.ok(store().lastInsertError)
  })
})

describe('editor store: workspace state', () => {
  beforeEach(() => reset())

  it('clears modal state when entering preview', () => {
    useEditorStore.setState({ paletteOpen: true, shortcutsOpen: true, publishOpen: true })
    store().setWorkspace('preview')
    assert.equal(store().workspace, 'preview')
    assert.equal(store().paletteOpen, false)
    assert.equal(store().shortcutsOpen, false)
    assert.equal(store().publishOpen, false)
  })
})

describe('editor store: serialization and storage failure paths', () => {
  beforeEach(() => reset())

  it('round-trips the project through json export and import', () => {
    const project = store().project
    const heading = createNode('heading', 'h1')
    useEditorStore.setState({
      project: {
        ...project,
        pages: [{ ...project.pages[0], root: { ...project.pages[0].root, children: [heading] } }],
      },
    })
    const raw = store().exportProjectJson()
    assert.ok(raw.includes('اختبار'))
    assert.equal(store().importProjectJson(raw), true)
    assert.equal(store().projectTrusted, false)
    assert.equal(findNode(store().project.pages[0].root, heading.id)?.type, 'heading')
  })

  it('fails the zip export without a browser download channel', async () => {
    const result = await store().exportSiteZip()
    assert.equal(result, false)
    assert.ok(store().lastInsertError)
  })

  it('fails publishing without storage', async () => {
    const result = await store().publishSite()
    assert.equal(result, false)
  })
})

describe('editor store: assets and components', () => {
  beforeEach(() => reset())

  it('refuses asset operations for missing ids', () => {
    assert.equal(store().removeAsset('nope'), false)
    assert.equal(store().renameAsset('nope', 'x'), false)
    assert.equal(store().insertAsset('nope'), false)
    assert.ok(store().lastInsertError)
  })

  it('creates, renames and deletes a component from the selection', () => {
    const project = store().project
    const inner = createNode('text', 'inner')
    const container = createNode('container', 'wrap')
    const root = { ...project.pages[0].root, children: [{ ...container, children: [inner] }] }
    useEditorStore.setState({
      project: { ...project, pages: [{ ...project.pages[0], root }] },
      selectedId: container.id,
    })
    assert.equal(store().createComponentFromSelected('بطاقة'), true)
    assert.equal(store().project.components.length, 1)
    const componentId = store().project.components[0].id
    assert.equal(store().renameComponentDef(componentId, 'بطاقة محدّثة'), true)
    assert.equal(store().project.components[0].name, 'بطاقة محدّثة')
    assert.equal(store().deleteComponentDef(componentId), true)
    assert.equal(store().project.components.length, 0)
  })
})

describe('editor store: structure edits', () => {
  beforeEach(() => reset())

  it('navigates the selection to parent and first child', () => {
    const project = store().project
    const container = createNode('container', 'wrap')
    const leaf = createNode('text', 'leaf')
    const root = { ...project.pages[0].root, children: [{ ...container, children: [leaf] }] }
    useEditorStore.setState({
      project: { ...project, pages: [{ ...project.pages[0], root }] },
      selectedId: leaf.id,
    })
    assert.equal(store().selectParentOfSelected(), true)
    assert.equal(store().selectedId, container.id)
    assert.equal(store().selectFirstChildOfSelected(), true)
    assert.equal(store().selectedId, leaf.id)
  })

  it('clears the page and drops a block inside a target', () => {
    const project = store().project
    const target = createNode('container', 'target')
    const root = { ...project.pages[0].root, children: [target] }
    useEditorStore.setState({
      project: { ...project, pages: [{ ...project.pages[0], root }] },
      selectedId: null,
    })
    assert.equal(
      store().dropBlock('heading', { targetId: target.id, placement: 'inside', rtl: true }),
      true,
    )
    assert.equal(findNode(store().project.pages[0].root, target.id)?.children[0]?.type, 'heading')
    assert.equal(store().clearPage(), true)
    assert.equal(store().project.pages[0].root.children.length, 0)
  })

  it('inserts and detaches a component instance', () => {
    const project = store().project
    const container = createNode('container', 'wrap')
    const root = { ...project.pages[0].root, children: [container] }
    useEditorStore.setState({
      project: { ...project, pages: [{ ...project.pages[0], root }] },
      selectedId: container.id,
    })
    assert.equal(store().createComponentFromSelected('بطاقة'), true)
    const componentId = store().project.components[0].id
    store().clearPage()
    assert.equal(store().insertComponent(componentId), true)
    const instance = store().project.pages[0].root.children[0]
    assert.equal(instance.componentId, componentId)
    assert.equal(store().selectedId, instance.id)
    assert.equal(store().detachSelectedComponent(), true)
    assert.equal(findNode(store().project.pages[0].root, instance.id)?.componentId, undefined)
  })

  it('wraps, duplicates and deletes the selection', () => {
    const project = store().project
    const heading = createNode('heading', 'h1')
    const root = { ...project.pages[0].root, children: [heading] }
    useEditorStore.setState({
      project: { ...project, pages: [{ ...project.pages[0], root }] },
      selectedId: heading.id,
    })
    assert.equal(store().wrapSelected('flex'), true)
    const wrapper = findNode(store().project.pages[0].root, store().selectedId ?? '')
    assert.equal(wrapper?.type, 'flex')

    assert.equal(store().duplicateSelected(), true)
    assert.equal(store().project.pages[0].root.children.length, 2)
    assert.equal(store().deleteSelected(), true)
    assert.equal(store().project.pages[0].root.children.length, 1)
  })

  it('moves a node with a drop intent', () => {
    const project = store().project
    const first = createNode('text', 'first')
    const second = createNode('text', 'second')
    const target = createNode('container', 'target')
    const root = { ...project.pages[0].root, children: [first, second, target] }
    useEditorStore.setState({
      project: { ...project, pages: [{ ...project.pages[0], root }] },
      selectedId: first.id,
    })
    const moved = store().moveNodeTo(first.id, {
      targetId: target.id,
      placement: 'inside',
      axis: 'vertical',
      rtl: true,
    })
    assert.equal(moved, true)
    const rootAfter = store().project.pages[0].root
    assert.deepEqual(
      rootAfter.children.map((child) => child.id),
      ['second', 'target'],
    )
    const targetAfter = findNode(rootAfter, target.id)
    assert.equal(targetAfter?.children[0]?.id, first.id)
  })

  it('moves several selected nodes into a container with one drop', () => {
    const project = store().project
    const first = createNode('text', 'first')
    const second = createNode('text', 'second')
    const target = createNode('container', 'target')
    const root = { ...project.pages[0].root, children: [first, second, target] }
    useEditorStore.setState({
      project: { ...project, pages: [{ ...project.pages[0], root }] },
      selectedId: first.id,
      multiIds: [first.id, second.id],
    })
    const moved = store().moveNodes([first.id, second.id], {
      targetId: target.id,
      placement: 'inside',
      axis: 'vertical',
      rtl: true,
    })
    assert.equal(moved, true)
    const rootAfter = store().project.pages[0].root
    assert.deepEqual(
      rootAfter.children.map((child) => child.id),
      ['target'],
    )
    const targetAfter = findNode(rootAfter, target.id)
    assert.deepEqual(
      targetAfter?.children.map((child) => child.id),
      [first.id, second.id],
    )
  })

  it('refuses a multi-node move when any node cannot be dropped', () => {
    const project = store().project
    const parent = createNode('container', 'parent')
    const child = createNode('text', 'child')
    const outsider = createNode('text', 'outsider')
    const root = {
      ...project.pages[0].root,
      children: [{ ...parent, children: [child] }, outsider],
    }
    useEditorStore.setState({
      project: { ...project, pages: [{ ...project.pages[0], root }] },
      selectedId: outsider.id,
    })
    // moving a parent into its own child is impossible; the whole move must be refused
    const moved = store().moveNodes([parent.id, child.id], {
      targetId: child.id,
      placement: 'inside',
      axis: 'vertical',
      rtl: true,
    })
    assert.equal(moved, false)
    assert.equal(findNode(store().project.pages[0].root, child.id)?.children.length, 0)
  })

  // Characterization for the createNodeActions split: the refusal paths carry
  // a message for the status bar and clear the drop preview; they had no test.
  it('reports a message when a block insert is refused, and clears it on success', () => {
    useEditorStore.setState({ selectedId: 'gone-from-another-page' })
    assert.equal(store().addBlock('text'), false)
    assert.ok(store().lastInsertError)

    useEditorStore.setState({ selectedId: store().project.pages[0].root.id })
    assert.equal(store().addBlock('text'), true)
    assert.equal(store().lastInsertError, null)
  })

  it('reports a message and clears the drop preview when a drop is refused', () => {
    const project = store().project
    const parent = createNode('container', 'parent')
    const child = createNode('text', 'child')
    const root = {
      ...project.pages[0].root,
      children: [{ ...parent, children: [child] }],
    }
    useEditorStore.setState({
      project: { ...project, pages: [{ ...project.pages[0], root }] },
      selectedId: null,
      dropPreview: { targetId: child.id, placement: 'inside', axis: 'vertical', rtl: true },
    })
    // a text leaf is not a container, so the drop cannot land inside it
    assert.equal(
      store().dropBlock('text', {
        targetId: child.id,
        placement: 'inside',
        axis: 'vertical',
        rtl: true,
      }),
      false,
    )
    assert.ok(store().lastInsertError)
    assert.equal(store().dropPreview, null)
  })

  it('reports a message and clears the drop preview when a single move is refused', () => {
    const project = store().project
    const parent = createNode('container', 'parent')
    const child = createNode('text', 'child')
    const root = {
      ...project.pages[0].root,
      children: [{ ...parent, children: [child] }],
    }
    useEditorStore.setState({
      project: { ...project, pages: [{ ...project.pages[0], root }] },
      selectedId: parent.id,
      dropPreview: { targetId: child.id, placement: 'inside', axis: 'vertical', rtl: true },
    })
    assert.equal(
      store().moveNodeTo(parent.id, {
        targetId: child.id,
        placement: 'inside',
        axis: 'vertical',
        rtl: true,
      }),
      false,
    )
    assert.ok(store().lastInsertError)
    assert.equal(store().dropPreview, null)
  })

  it('refuses to delete the page root with a message', () => {
    const rootId = store().project.pages[0].root.id
    assert.equal(store().deleteNodes([rootId]), false)
    assert.ok(store().lastInsertError)
  })
})

describe('editor store: chrome and viewport', () => {
  beforeEach(() => reset())

  it('tracks panel visibility, widths and density', () => {
    const presets = store().workspacePresets()
    assert.ok(presets.length >= 1)
    assert.equal(store().applyWorkspace(presets[0].id), true)
    store().saveCustomWorkspace()
    assert.ok(store().workspacePresets().length > presets.length)

    store().setPanelVisible('left', false)
    assert.equal(store().panels.left, false)
    store().togglePanel('left')
    assert.equal(store().panels.left, true)
    store().setPanelWidth('left', 400)
    assert.equal(store().panelWidths.left, 400)
    store().setDensity('compact')
    assert.equal(store().density, 'compact')
    store().setPanelFontScale(9)
    assert.ok(store().panelFontScale <= 1.1)
    store().setPanelVisible('left', false)
    store().resetLayout()
    const afterReset = store().panels
    store().setPanelVisible('left', false)
    store().resetLayout()
    assert.deepEqual(store().panels, afterReset)
  })

  it('clamps zoom and toggles overlays', () => {
    store().setZoom(99)
    assert.ok(store().zoom <= 4)
    store().setZoom(0)
    assert.ok(store().zoom >= 0.25)
    const before = store().gridOverlay
    store().toggleGridOverlay()
    assert.equal(store().gridOverlay, !before)
  })

  it('opens the timeline and sets the playhead', () => {
    store().toggleTimeline()
    assert.equal(store().timelineOpen, true)
    store().setPlayhead(3)
    assert.equal(store().playhead, 3)
  })

  it('switches theme and locale through the chrome layer', () => {
    store().setTheme('dark')
    assert.equal(store().theme, 'dark')
    store().setLocale('en')
    assert.equal(store().locale, 'en')
  })
})
