import type { Node } from './types.ts'

export function hasModal(node: Node): boolean {
  if (node.type === 'modal') return true
  for (const child of node.children) {
    if (hasModal(child)) return true
  }
  return false
}

export const MODAL_SCRIPT_BODY = `(function () {
  var openStack = []

  function isFocusable(el) {
    return /input|select|textarea|button|a/.test(el.tagName.toLowerCase()) || el.isContentEditable
  }

  function getFirstFocusable(root) {
    for (const child of root.querySelectorAll('*')) {
      if (isFocusable(child)) {
        return child
      }
    }
    return null
  }

  function trapFocus(dialog) {
    const focusable = dialog.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    )
    var first = focusable[0]
    var last = focusable[focusable.length - 1]

    function handleKeydown(event) {
      if (event.key !== 'Tab') return
      if (event.shiftKey) {
        if (document.activeElement === first) {
          event.preventDefault()
          last.focus()
        }
      } else {
        if (document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }

    document.addEventListener('keydown', handleKeydown, { capture: true, passive: false })
    return function () {
      document.removeEventListener('keydown', handleKeydown, { capture: true, passive: false })
    }
  }

  function openModal(triggerElement) {
    var modal = triggerElement?.closest('[data-qmodal]')
    if (!modal) return
    var backdrop = modal.querySelector('[data-qmodal-backdrop]')
    var dialog = modal.querySelector('[data-qmodal-dialog]')

    if (!backdrop || !dialog) return

    // Remove hidden from backdrop
    backdrop.hidden = false

    // Save last focused element
    openStack.push(document.activeElement)

    // Trap focus inside dialog
    var cleanup = trapFocus(dialog)

    // Push cleanup onto openStack alongside the saved element
    openStack.push(cleanup)

    // Move focus to first focusable element inside dialog, or dialog itself
    var firstFocusable = getFirstFocusable(dialog)
    if (firstFocusable) {
      firstFocusable.focus()
    } else {
      dialog.setAttribute('tabindex', '-1')
      dialog.focus()
    }
  }

  function closeModal() {
    // Pop cleanup function and run it to remove the focus trap listener
    var cleanup = openStack.pop()
    if (cleanup && typeof cleanup === 'function') {
      cleanup()
    }

    // Pop the saved element (the one that had focus before the modal opened)
    var savedElement = openStack.pop()
    if (!savedElement) return

    // Find the modal container using the saved element
    var modal = savedElement.closest('[data-qmodal]')
    if (!modal) return

    var backdrop = modal.querySelector('[data-qmodal-backdrop]')
    var dialog = modal.querySelector('[data-qmodal-dialog]')

    if (!backdrop || !dialog) return

    // Restore hidden on backdrop
    backdrop.hidden = true

    // Restore focus to the saved element (the one that triggered the modal)
    if (savedElement.focus) {
      savedElement.focus()
    }
  }

  // Delegate click handler for opening modals
  document.addEventListener('click', function (event) {
    var target = event.target
    if (target.closest('[data-qmodal-open]')) {
      event.preventDefault()
      openModal(target)
    }
  }, true)

  // Close on [data-qmodal-close] click
  document.addEventListener('click', function (event) {
    var target = event.target
    if (target.closest('[data-qmodal-close]')) {
      event.preventDefault()
      closeModal()
    }
  }, true)

  // Close on backdrop click (only when target === backdrop)
  document.addEventListener('click', function (event) {
    var target = event.target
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
