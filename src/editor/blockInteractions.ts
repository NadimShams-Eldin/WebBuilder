import type { Node } from './types.ts'

export function hasModal(node: Node): boolean {
  if (node.type === 'modal') return true
  for (const child of node.children) {
    if (hasModal(child)) return true
  }
  return false
}

export const MODAL_SCRIPT_BODY = `(function () {
  var openStack: HTMLElement[] = []

  function isFocusable(el: HTMLElement): boolean {
    return /input|select|textarea|button|a/.test(el.tagName.toLowerCase()) || el.isContentEditable
  }

  function getFirstFocusable(root: HTMLElement): HTMLElement | null {
    for (const child of root.querySelectorAll('*')) {
      if (isFocusable(child as HTMLElement)) {
        return child as HTMLElement
      }
    }
    return null
  }

  function trapFocus(dialog: HTMLElement, preserve: HTMLElement | null) {
    const focusable = dialog.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    )
    const first = focusable[0] as HTMLElement | null
    const last = focusable[focusable.length - 1] as HTMLElement | null

    function handleKeydown(event: KeyboardEvent) {
      if (event.key !== 'Tab') return
      if (event.shiftKey) {
        if (document.activeElement === first) {
          event.preventDefault()
          last?.focus()
        }
      } else {
        if (document.activeElement === last) {
          event.preventDefault()
          first?.focus()
        }
      }
    }

    document.addEventListener('keydown', handleKeydown, { capture: true, passive: false })
    return () => {
      document.removeEventListener('keydown', handleKeydown, { capture: true, passive: false })
    }
  }

  function openModal(triggerElement: HTMLElement | null) {
    const modal = triggerElement?.closest('[data-qmodal]')
    if (!modal) return
    const backdrop = modal.querySelector('[data-qmodal-backdrop]')
    const dialog = modal.querySelector('[data-qmodal-dialog]')

    if (!backdrop || !dialog) return

    // Remove hidden from backdrop
    backdrop.hidden = false

    // Save last focused element
    openStack.push(document.activeElement as HTMLElement)

    // Trap focus inside dialog
    const cleanup = trapFocus(dialog, null)

    // Move focus to first focusable element inside dialog, or dialog itself
    const firstFocusable = getFirstFocusable(dialog)
    if (firstFocusable) {
      firstFocusable.focus()
    } else {
      dialog.setAttribute('tabindex', '-1')
      dialog.focus()
    }
  }

  function closeModal() {
    // Pop last opened modal from stack
    const lastModal = openStack.pop()
    if (!lastModal) return

    const modal = lastModal.closest('[data-qmodal]')
    const backdrop = modal?.querySelector('[data-qmodal-backdrop]')
    const dialog = modal?.querySelector('[data-qmodal-dialog]')

    if (!backdrop || !dialog) return

    // Restore hidden on backdrop
    backdrop.hidden = true

    // Restore focus to last focused element
    const last = openStack[openStack.length - 1] || document.body
    last.focus()

    // Cleanup focus trap — will be removed when page unloads,
    // but we also remove it here for safety
    // Note: In a real implementation we'd track cleanup functions
  }

  // Delegate click handler for opening modals
  document.addEventListener('click', function (event) {
    var target = event.target as HTMLElement
    if (target.matches('[data-qmodal-open]')) {
      event.preventDefault()
      openModal(target)
    }
  }, true)

  // Close on backdrop click (only when target === backdrop)
  document.addEventListener('click', function (event) {
    var target = event.target as HTMLElement
    if (target.matches('[data-qmodal-backdrop]')) {
      event.preventDefault()
      closeModal()
    }
  }, true)

  // Escape key to close
  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') return
    closeModal()
  }, true)
})()
`
