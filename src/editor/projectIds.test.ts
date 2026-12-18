import assert from 'node:assert/strict'
import { beforeEach, describe, test } from 'node:test'
import { createId, resetNodeIdSeq } from './createNode.ts'
import { collectProjectIds } from './projectIds.ts'
import { sanitizeProject } from './projectJson.ts'
import type { Node } from './types.ts'

type RawNode = {
  id: string
  type: 'container'
  children: RawNode[]
  interactions?: Array<{
    id: string
    event: 'click'
    action: 'play'
    targetId: string
  }>
}

function rawNodeAtDepth(depth: number, leafId: string): RawNode {
  const root: RawNode = { id: 'root', type: 'container', children: [] }
  let current = root
  for (let level = 1; level <= depth; level += 1) {
    const child: RawNode = { id: `depth_${level}`, type: 'container', children: [] }
    current.children.push(child)
    current = child
  }
  current.id = leafId
  return root
}

function rawProject(root: RawNode): Record<string, unknown> {
  return {
    id: 'project_1',
    version: 1,
    pages: [{ id: 'page_1', name: 'Page', slug: 'page', root }],
    assets: [],
    components: [],
  }
}

function nodeAtDepth(root: Node, depth: number): Node {
  let current = root
  for (let level = 0; level < depth; level += 1) {
    const child = current.children[0]
    assert.ok(child)
    current = child
  }
  return current
}

describe('project id ownership', () => {
  beforeEach(() => {
    resetNodeIdSeq()
  })

  test('should not mint a node id at the sanitizer depth limit after sanitizing a project', () => {
    const raw = rawProject(rawNodeAtDepth(64, 'n_1'))

    const sanitized = sanitizeProject(raw)

    assert.ok(sanitized)
    assert.equal(nodeAtDepth(sanitized.pages[0].root, 64).id, 'n_1')
    assert.notEqual(createId(), 'n_1')
  })

  test('should exclude a node id beyond the sanitizer depth limit', () => {
    const raw = rawProject(rawNodeAtDepth(65, 'n_65'))

    const ids = collectProjectIds(raw)

    assert.equal(ids.includes('n_65'), false)
  })

  test('should collect every retained project owner id', () => {
    const raw: Record<string, unknown> = {
      id: 'project_1',
      pages: [
        {
          id: 'page_1',
          root: {
            id: 'node_1',
            type: 'container',
            children: [],
            interactions: [
              { id: 'interaction_1', event: 'click', action: 'play', targetId: 'node_1' },
            ],
          },
        },
      ],
      assets: [{ id: 'asset_1' }],
      components: [
        {
          id: 'component_1',
          root: { id: 'component_node_1', type: 'container', children: [] },
        },
      ],
    }

    const ids = new Set(collectProjectIds(raw))

    assert.equal(ids.has('project_1'), true)
    assert.equal(ids.has('page_1'), true)
    assert.equal(ids.has('node_1'), true)
    assert.equal(ids.has('interaction_1'), true)
    assert.equal(ids.has('asset_1'), true)
    assert.equal(ids.has('component_1'), true)
    assert.equal(ids.has('component_node_1'), true)
  })

  test('should return no ids when the project value is not a record', () => {
    assert.deepEqual(collectProjectIds(null), [])
  })
})
