import assert from 'node:assert/strict'
import { it } from 'node:test'
import { stepOptions } from './designSteps.ts'

it('should sort numeric steps numerically when all keys are numeric', () => {
  assert.deepEqual(stepOptions({ '10': 'wide', '2': 'mid', '1': 'small' }), ['1', '2', '10'])
})

it('should preserve insertion order for named steps when any key is non-numeric', () => {
  assert.deepEqual(stepOptions({ lg: 'large', sm: 'small', md: 'medium' }), ['lg', 'sm', 'md'])
})

it('should keep the first ordered steps when the cap is reached', () => {
  assert.deepEqual(stepOptions({ '3': 'c', '1': 'a', '2': 'b' }, 2), ['1', '2'])
})
