import assert from 'node:assert/strict'
import { describe, it, beforeEach } from 'node:test'
import { createNode, isContainerType, resetNodeIdSeq } from './createNode.ts'
import { createProject } from './createProject.ts'

describe('createNode', () => {
  beforeEach(() => {
    resetNodeIdSeq()
  })

  it('sets defaults per type', () => {
    const heading = createNode('heading', 'h')
    assert.equal(heading.type, 'heading')
    assert.equal(heading.props.text, 'عنوان')
    assert.equal(heading.props.level, 2)
    assert.deepEqual(heading.children, [])

    const flex = createNode('flex', 'f')
    assert.equal(flex.style.display, 'flex')
    assert.equal(flex.style.gap, '1rem')

    const input = createNode('input', 'i')
    assert.equal(input.props.inputType, 'text')
  })

  it('marks only container types as parents', () => {
    assert.equal(isContainerType('container'), true)
    assert.equal(isContainerType('flex'), true)
    assert.equal(isContainerType('grid'), true)
    assert.equal(isContainerType('form'), true)
    assert.equal(isContainerType('carousel'), true)
    assert.equal(isContainerType('heading'), false)
    assert.equal(isContainerType('button'), false)
  })

  it('builds a toggle with its label and state defaults', () => {
    const node = createNode('toggle', 'tg1')
    assert.equal(node.type, 'toggle')
    assert.equal(node.name, 'مفتاح')
    assert.deepEqual(node.props, { text: 'تشغيل', checked: false, disabled: false })
    assert.equal(node.style.display, 'inline-flex')
    assert.equal(node.style.alignItems, 'center')
  })

  it('builds tabs as a container with no own props', () => {
    const node = createNode('tabs', 'tb1')
    assert.equal(node.type, 'tabs')
    assert.equal(node.name, 'تبويبات')
    assert.deepEqual(node.props, {})
    assert.equal(node.style.display, 'flex')
    assert.equal(isContainerType('tabs'), true)
  })

  it('builds a modal as a container with the open flag off', () => {
    const node = createNode('modal', 'md1')
    assert.equal(node.type, 'modal')
    assert.equal(node.name, 'نافذة منبثقة')
    assert.deepEqual(node.props, { open: false })
    assert.equal(node.style.display, 'flex')
    assert.equal(isContainerType('modal'), true)
  })
})

describe('createProject', () => {
  it('creates a project with a container root page', () => {
    resetNodeIdSeq()
    const project = createProject('قطمة')
    assert.equal(project.name, 'قطمة')
    assert.equal(project.pages.length, 1)
    assert.equal(project.pages[0].root.type, 'container')
    assert.equal(project.theme.direction, 'rtl')
  })

  it('writes its own content language, independent of the direction', () => {
    const project = createProject('قطمة')
    assert.equal(project.language, 'ar')
    // the two fields answer different questions: the layout may flip to ltr
    // while the language stays what it was written as
    project.theme.direction = 'ltr'
    assert.equal(project.language, 'ar')
  })
})
