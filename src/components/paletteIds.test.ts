import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { paletteOptionId } from './paletteIds.ts'

/** The combobox points at the active row with aria-activedescendant, and the
 *  row itself has to carry that id — both sides build it with one function so
 *  they can never drift apart. */
describe('palette option ids', () => {
  it('builds the id the combobox points at', () => {
    assert.equal(paletteOptionId(':r1:', 'insert:container'), ':r1:-option-insert:container')
  })

  it('gives every command its own id', () => {
    const ids = ['a', 'b', 'c'].map((id) => paletteOptionId('list', id))
    assert.equal(new Set(ids).size, 3)
  })

  it('never produces an id with whitespace', () => {
    assert.equal(/\s/.test(paletteOptionId('list', 'insert:container')), false)
  })
})
