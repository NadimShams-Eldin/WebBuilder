import assert from 'node:assert/strict'
import { beforeEach, describe, it } from 'node:test'
import { createProject } from './createProject.ts'
import { useEditorStore } from './store.ts'
import { useDesignStore } from './designStore.ts'
import { defaultDesign, attachTokens } from './designTokens.ts'
import { createNode } from './createNode.ts'

describe('design store: token signal attachment on exact matches', () => {
  beforeEach(() => {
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
    })
  })

  it('attaches a signal automatically when a written value matches a step', () => {
    const design = defaultDesign()
    const node = createNode('button', 'b_1')
    node.style = { padding: '1rem', color: '#ff0000' }
    const tagged = attachTokens(design, node)
    assert.deepEqual(tagged.tokens, { padding: 'space-4' })
    assert.equal(tagged.style.color, '#ff0000')
  })

  it('does not attach a signal when the value does not match a step', () => {
    const design = defaultDesign()
    const node = createNode('button', 'b_2')
    node.style = { padding: '3px', color: '#ff0000' }
    const tagged = attachTokens(design, node)
    assert.equal(tagged.tokens, undefined)
  })
})

describe('design store: editStep propagation', () => {
  let designStore: ReturnType<typeof useDesignStore.getState>

  beforeEach(() => {
    const project = createProject('اختبار')
    // Add two button nodes to the page root
    let nodeWithSignal = createNode('button', 'b_1')
    nodeWithSignal.style = { padding: '1rem' }
    nodeWithSignal = attachTokens(defaultDesign(), nodeWithSignal)

    const nodeWithoutSignal = createNode('button', 'b_2')
    nodeWithoutSignal.style = { padding: '1rem' }
    // No tokens attached

    // Add nodes to project root children
    project.pages[0].root.children = [
      { ...nodeWithSignal, id: 'n1' },
      { ...nodeWithoutSignal, id: 'n2' },
    ]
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
    })
    designStore = useDesignStore.getState()
  })

  it('propagates a step edit only to nodes carrying the token signal', () => {
    designStore.editStep('space', '4', '2rem')

    // the store replaces the project immutably: read the live state
    const project = useEditorStore.getState().project
    const nodeWithSignal = project.pages[0].root.children.find((c: any) => c.id === 'n1')
    const nodeWithoutSignal = project.pages[0].root.children.find((c: any) => c.id === 'n2')

    assert.equal(nodeWithSignal?.style.padding, '2rem', 'node with signal should get new value')
    assert.equal(
      nodeWithoutSignal?.style.padding,
      '1rem',
      'node without signal should keep its value',
    )
  })

  it('propagates a step edit across pages and to every tagged prop', () => {
    const project = createProject('اختبار')
    let first = createNode('button', 'b_1')
    first.style = { padding: '1rem', gap: '1rem' }
    first = attachTokens(defaultDesign(), first)
    let second = createNode('button', 'b_2')
    second.style = { padding: '1rem' }
    second = attachTokens(defaultDesign(), second)
    project.pages[0].root.children = [{ ...first, id: 'n1' }]
    project.pages.push({
      id: 'p2',
      name: 'Home 2',
      slug: 'index-2',
      root: { ...second, id: 'n2' },
    })
    useEditorStore.setState({ project, activePageId: project.pages[0]?.id ?? null })
    designStore.editStep('space', '4', '2rem')

    const after = useEditorStore.getState().project
    const nodeOne = after.pages[0].root.children.find((c: any) => c.id === 'n1')
    const nodeTwo = after.pages[1].root
    // both pages' tagged nodes followed the step
    assert.equal(nodeOne?.style.padding, '2rem', 'page-1 padding followed')
    assert.equal(nodeTwo?.style.padding, '2rem', 'page-2 padding followed')
    // every tagged prop on the node followed, not just the first
    assert.equal(nodeOne?.style.gap, '2rem', 'page-1 gap followed too')
    // the project survived the edit and carries the new design
    assert.equal(after.design?.space['4'], '2rem')
  })

  it('drops a font asset registration whose asset id is not a safe id', () => {
    const before = useDesignStore.getState().design.fontAssets
    designStore.registerFontAsset('sans', 'bad id!')
    const after = useDesignStore.getState().design.fontAssets
    assert.deepEqual(after, before)
  })

  it('keeps the stored value when the referenced step is gone', () => {
    const design = defaultDesign()
    const node = createNode('button', 'b_3')
    node.style = { padding: '1rem' }
    const tagged = attachTokens(design, node)
    assert.deepEqual(tagged.tokens, { padding: 'space-4' })
    // the step disappears from the design
    const shrunk = { ...design, space: { '8': '2rem' } }
    const reTagged = attachTokens(shrunk, tagged)
    // the stored value is untouched; a re-attach recomputes the signal set, and a
    // stale signal never rewrites the value
    assert.equal(reTagged.style.padding, '1rem')
    assert.equal(reTagged.tokens?.padding, undefined)
  })
})
