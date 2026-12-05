import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { rowView } from './layerRowView.ts'
import type { Node } from '../editor/types.ts'

function node(id: string, children: Node[] = []): Node {
  return {
    id,
    type: 'container',
    name: id,
    props: {},
    style: {},
    animation: null,
    interactions: [],
    children,
  }
}

/** The inputs every row reads, with the node passed first. */
function inputs(node: Node, over: Partial<Omit<Parameters<typeof rowView>[0], 'node'>> = {}) {
  return {
    node,
    selectedId: null,
    multiIds: new Set<string>(),
    collapsed: new Set<string>(),
    visibleIds: null,
    searching: false,
    labelOf: (n: Node) => n.name,
    ...over,
  }
}

describe('layer row view', () => {
  it('marks the selected row primary and gives it the primary tone', () => {
    const view = rowView(inputs(node('a'), { selectedId: 'a' }))
    assert.equal(view.primary, true)
    assert.equal(view.multi, false)
    assert.match(view.rowClass, /bg-blue-50/)
  })

  it('marks a row inside the multi-selection but never the primary one', () => {
    const tree = node('a', [node('b'), node('c')])
    const other = rowView(
      inputs(tree.children[0], { selectedId: 'c', multiIds: new Set(['b', 'c']) }),
    )
    assert.equal(other.primary, false)
    assert.equal(other.multi, true)
    assert.match(other.rowClass, /bg-blue-100/)

    const primary = rowView(
      inputs(tree.children[1], { selectedId: 'c', multiIds: new Set(['b', 'c']) }),
    )
    assert.equal(primary.multi, false)
    // the primary tone wins even when the row is inside the multi-selection
    assert.match(primary.rowClass, /bg-blue-50/)
  })

  it('closes a collapsed parent and opens it again when expanded', () => {
    const tree = node('a', [node('b')])
    const collapsed = rowView(inputs(tree, { collapsed: new Set(['a']) }))
    assert.equal(collapsed.isCollapsed, true)
    assert.equal(collapsed.open, false)

    const open = rowView(inputs(tree))
    assert.equal(open.isCollapsed, false)
    assert.equal(open.open, true)
  })

  it('opens a collapsed parent while searching so the matches stay reachable', () => {
    const tree = node('a', [node('b'), node('c')])
    const view = rowView(
      inputs(tree, { collapsed: new Set(['a']), searching: true, visibleIds: new Set(['b']) }),
    )
    assert.equal(view.open, true)
  })

  it('keeps a parent closed when searching matches nothing inside it', () => {
    const tree = node('a', [node('b')])
    const view = rowView(inputs(tree, { searching: true, visibleIds: new Set(['c']) }))
    assert.equal(view.open, false)
  })

  it('reports a leaf as having no children, and its open flag is inert', () => {
    const view = rowView(inputs(node('a')))
    assert.equal(view.hasChildren, false)
    // open only tracks the collapsed flag; a leaf draws no disclosure, so the
    // row view leaves it true
    assert.equal(view.open, true)
  })

  it('takes the label from the injected label function', () => {
    const view = rowView(inputs(node('a'), { labelOf: () => 'تسمية' }))
    assert.equal(view.label, 'تسمية')
  })
})
