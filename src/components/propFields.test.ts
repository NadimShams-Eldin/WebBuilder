import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createNode } from '../editor/createNode.ts'
import { inputToProp, propToInput } from './propFields.ts'

describe('prop input conversion', () => {
  it('reads an array prop as one item per line', () => {
    const node = createNode('list')
    assert.equal(propToInput(node, 'items'), 'عنصر 1\nعنصر 2\nعنصر 3')
  })

  it('writes a multi-line value back as an array', () => {
    assert.deepEqual(inputToProp('items', 'أ\nب\nج'), {
      items: ['أ', 'ب', 'ج'],
    })
  })

  it('round-trips a list without losing an item', () => {
    const node = createNode('list')
    const text = propToInput(node, 'items')
    const patch = inputToProp('items', `${text}\nرابع`)
    assert.deepEqual(patch.items, ['عنصر 1', 'عنصر 2', 'عنصر 3', 'رابع'])
  })

  it('reads and writes boolean props as true/false strings', () => {
    const node = createNode('video')
    assert.equal(propToInput(node, 'controls'), 'true')
    assert.equal(propToInput(node, 'autoplay'), 'false')
    assert.deepEqual(inputToProp('controls', 'false'), { controls: false })
    assert.deepEqual(inputToProp('loop', 'true'), { loop: true })
  })

  it('coerces the toggle disabled flag to a boolean', () => {
    assert.equal(propToInput(createNode('toggle'), 'disabled'), 'false')
    assert.deepEqual(inputToProp('disabled', 'true'), { disabled: true })
    assert.deepEqual(inputToProp('disabled', 'false'), { disabled: false })
  })

  it('coerces the modal open flag to a boolean', () => {
    assert.deepEqual(inputToProp('open', 'true'), { open: true })
    assert.deepEqual(inputToProp('open', 'false'), { open: false })
  })

  it('keeps a heading level inside the 1..6 range', () => {
    assert.deepEqual(inputToProp('level', '4'), { level: 4 })
    assert.deepEqual(inputToProp('level', '9'), { level: 2 })
    assert.deepEqual(inputToProp('level', 'abc'), { level: 2 })
  })

  it('passes plain text through unchanged', () => {
    assert.equal(propToInput(createNode('heading'), 'text'), 'عنوان')
    assert.deepEqual(inputToProp('href', 'https://example.com'), {
      href: 'https://example.com',
    })
  })

  it('reports an absent prop as an empty string', () => {
    assert.equal(propToInput(createNode('text'), 'href'), '')
  })
})
