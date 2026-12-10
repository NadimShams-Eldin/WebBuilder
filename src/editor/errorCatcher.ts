/**
 * Global error capture for errors React boundaries cannot see:
 * event-handler errors and unhandled promise rejections.
 *
 * The catchers are pure so they can be unit-tested without a DOM.
 */

export type CapturedError = {
  message: string
  kind: 'error' | 'unhandledrejection'
  source?: string
}

type DomListener = {
  addEventListener: (type: string, fn: (event: unknown) => void) => void
  removeEventListener: (type: string, fn: (event: unknown) => void) => void
}

function messageOf(event: unknown): string {
  if (!event || typeof event !== 'object') return String(event)
  const error =
    (event as { error?: unknown; reason?: unknown }).error ?? (event as { reason?: unknown }).reason
  if (error instanceof Error && error.message) return error.message
  if (typeof error === 'string' && error) return error
  const message = (event as { message?: unknown }).message
  return typeof message === 'string' && message ? message : 'unknown error'
}

function sourceOf(event: unknown): string | undefined {
  const target = (event as { target?: { tagName?: unknown } })?.target
  const tag =
    target && typeof target === 'object' ? (target as { tagName?: unknown }).tagName : undefined
  return typeof tag === 'string' ? tag.toLowerCase() : undefined
}

/** Builds the handler for window 'error' events. */
export function createWindowErrorHandler(onError: (captured: CapturedError) => void) {
  return (event: unknown) => {
    onError({ message: messageOf(event), kind: 'error', source: sourceOf(event) })
  }
}

/** Builds the handler for window 'unhandledrejection' events. */
export function createRejectionHandler(onError: (captured: CapturedError) => void) {
  return (event: unknown) => {
    onError({ message: messageOf(event), kind: 'unhandledrejection' })
  }
}

/** Attaches both handlers and returns a detach function. */
export function installGlobalErrorHandlers(
  listener: DomListener,
  onError: (captured: CapturedError) => void,
): () => void {
  const onWindowError = createWindowErrorHandler(onError)
  const onRejection = createRejectionHandler(onError)
  listener.addEventListener('error', onWindowError)
  listener.addEventListener('unhandledrejection', onRejection)
  return () => {
    listener.removeEventListener('error', onWindowError)
    listener.removeEventListener('unhandledrejection', onRejection)
  }
}
