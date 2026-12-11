import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { filterStyle, isAllowedCssProp, toKebabCase } from './cssWhitelist.ts'

describe('css whitelist', () => {
  it('accepts classified props and kebab-cases them', () => {
    assert.equal(isAllowedCssProp('flexDirection'), true)
    assert.equal(isAllowedCssProp('backgroundColor'), true)
    assert.equal(isAllowedCssProp('onclick'), false)
    assert.equal(toKebabCase('backgroundColor'), 'background-color')
    assert.equal(toKebabCase('gridTemplateColumns'), 'grid-template-columns')
  })

  it('drops unknown style keys', () => {
    const filtered = filterStyle({
      color: 'red',
      width: '10px',
      behavior: 'malicious',
      expression: '1+1',
    })
    assert.deepEqual(filtered, [
      ['width', '10px'],
      ['color', 'red'],
    ])
  })
})
