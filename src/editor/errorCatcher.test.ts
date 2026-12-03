import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  createRejectionHandler,
  createWindowErrorHandler,
  installGlobalErrorHandlers,
} from './errorCatcher.ts'

describe('global error capture', () => {
  it('captures an Error object from a window error event', () => {
    const seen: string[] = []
    const handler = createWindowErrorHandler((captured) => seen.push(captured.message))
    const error = new Error('boom')
    handler({ error, target: { tagName: 'BUTTON' } })
    assert.deepEqual(seen, ['boom'])
  })

  it('captures a string reason from an unhandled rejection', () => {
    const seen: string[] = []
    const handler = createRejectionHandler((captured) => seen.push(captured.message))
    handler({ reason: 'rejected' })
    assert.deepEqual(seen, ['rejected'])
  })

  it('falls back to a message when there is no error object', () => {
    const seen: string[] = []
    const handler = createWindowErrorHandler((captured) => seen.push(captured.message))
    handler({ message: 'plain message' })
    assert.deepEqual(seen, ['plain message'])
    createRejectionHandler((captured) => seen.push(captured.message))({})
    assert.deepEqual(seen, ['plain message', 'unknown error'])
  })

  it('attaches and detaches both listeners', () => {
    const added: string[] = []
    const removed: string[] = []
    const listener = {
      addEventListener: (type: string, fn: (event: unknown) => void) => {
        added.push(type)
        ;(listener as unknown as Record<string, unknown>)[type] = fn
      },
      removeEventListener: (type: string) => removed.push(type),
    }
    const detach = installGlobalErrorHandlers(listener, () => {})
    assert.deepEqual(added, ['error', 'unhandledrejection'])
    detach()
    assert.deepEqual(removed, ['error', 'unhandledrejection'])
  })
})
