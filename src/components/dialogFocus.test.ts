import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { tabWrapTarget } from './dialogFocus.ts'

/** The trap decision is pure: given the ordered tabbables of a dialog and the
 *  element that holds the focus, it says where a Tab press has to land. */
describe('dialog focus trap', () => {
  it('leaves the browser order alone in the middle of the list', () => {
    assert.equal(tabWrapTarget(['a', 'b', 'c'], 'b', false), null)
    assert.equal(tabWrapTarget(['a', 'b', 'c'], 'b', true), null)
  })

  it('wraps forwards from the last tabbable to the first', () => {
    assert.equal(tabWrapTarget(['a', 'b', 'c'], 'c', false), 'first')
  })

  it('wraps backwards from the first tabbable to the last', () => {
    assert.equal(tabWrapTarget(['a', 'b', 'c'], 'a', true), 'last')
  })

  it('pulls a focus that escaped the dialog back in', () => {
    assert.equal(tabWrapTarget(['a', 'b'], 'outside', false), 'first')
    assert.equal(tabWrapTarget(['a', 'b'], 'outside', true), 'last')
  })

  it('does nothing when the dialog has no tabbable element', () => {
    assert.equal(tabWrapTarget([], 'outside', false), null)
    assert.equal(tabWrapTarget([], undefined, true), null)
  })
})
