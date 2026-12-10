import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { joinLength, splitLength } from './propertyFields.ts'

describe('length unit split and join', () => {
  it('splits a value that carries its own unit', () => {
    assert.deepEqual(splitLength('1.5rem'), { number: '1.5', unit: 'rem' })
    assert.deepEqual(splitLength('100%'), { number: '100', unit: '%' })
    assert.deepEqual(splitLength('40px'), { number: '40', unit: 'px' })
  })

  it('defaults a bare number to pixels', () => {
    assert.deepEqual(splitLength('16'), { number: '16', unit: 'px' })
    assert.deepEqual(splitLength('-2.5'), { number: '-2.5', unit: 'px' })
  })

  it('reports an unparseable value as empty', () => {
    assert.deepEqual(splitLength(''), { number: '', unit: '' })
    assert.deepEqual(splitLength('auto'), { number: '', unit: '' })
  })

  it('round-trips a value through split and join', () => {
    for (const value of ['1rem', '2.25rem', '50%', '0px', '12.5px']) {
      const parsed = splitLength(value)
      assert.equal(joinLength(parsed.number, parsed.unit), value)
    }
  })

  it('joins a bare number with the picked unit', () => {
    assert.equal(joinLength('16', 'px'), '16px')
    assert.equal(joinLength('0', 'rem'), '0rem')
  })

  it('keeps an empty value empty instead of inventing a unit', () => {
    assert.equal(joinLength('', 'px'), '')
  })
})
