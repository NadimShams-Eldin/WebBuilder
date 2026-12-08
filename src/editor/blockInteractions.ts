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

  // Shared tabbable predicate: visible, non-disabled, non-hidden elements
  function isTabbable(el) {
    if (!el || el.nodeType !== 1) return false
    // Check visibility (not hidden, not detached)
    const style = window.getComputedStyle(el)
    if (style.display === 'none') return false
    if (style.visibility === 'hidden') return false
    if (style.opacity === '0') return false
    // Check disabled for form elements
    if (el.disabled) return false
    // Tag check: input, select, textarea, button, a, [href], [tabindex], [contenteditable]
    const tag = el.tagName.toLowerCase()
    if (tag === 'input' || tag === 'select' || tag === 'textarea' || tag === 'button' || tag === 'a') return true
    if (el.getAttribute('href')) return true
    if (el.getAttribute('tabindex')) {
      const idx = el.getAttribute('tabindex')
      return idx !== '-1' && !(Number(idx) < 0)
    }
    if (el.isContentEditable) return true
    return false
  }

  function getTabbable(root) {
    const elements = []
    for (const child of root.querySelectorAll('*')) {
      if (isTabbable(child)) {
        elements.push(child)
      }
    }
    return elements
  }

  function trapFocus(dialog) {
    var focusable = getTabbable(dialog)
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

  // Initialize any initially-open modals into the state machine
  function initOpenModals() {
    // Find all modals that are already open (backdrop has no 'hidden' attribute)
    var allModals = document.querySelectorAll('[data-qmodal]')
    for (var i = 0; i < allModals.length; i++) {
      var modal = allModals[i]
      var backdrop = modal.querySelector('[data-qmodal-backdrop]')
      // If backdrop does not have 'hidden', the modal was opened initially
      if (!backdrop.hasAttribute('hidden')) {
        // Find the trigger inside this modal
        var trigger = modal.querySelector('[data-qmodal-open]')
        if (trigger) {
          // Open it using the same logic as click-activated openModal
          openModal(trigger)
        }
      }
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
    var savedElement = document.activeElement
    // Capture the modal root at open time so closeModal can find it
    // even when the trigger is not focusable (e.g. text/heading inside display:contents)
    var modalRoot = modal

    // Save savedElement, modalRoot, and cleanup on the stack
    openStack.push(savedElement)
    openStack.push(modalRoot)

    // Trap focus inside dialog
    var cleanup = trapFocus(dialog)

    // Push cleanup onto openStack alongside the saved element and modal root
    openStack.push(cleanup)

    // Move focus to first tabbable element inside dialog, or dialog itself
    var focusable = getTabbable(dialog)
    if (focusable && focusable.length > 0) {
      focusable[0].focus()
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

    // Pop the modal root (captured at open time)
    var modalRoot = openStack.pop()
    if (!modalRoot) return

    // Pop the saved element (the one that had focus before the modal opened)
    var savedElement = openStack.pop()
    if (!savedElement) return

    // Use the stored modal root (not re-derived from savedElement)
    var modal = modalRoot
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

  // NEW: Handle Enter/Space key activation for non-native triggers (headings, images, etc.)
  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Enter' && event.key !== ' ') return
    var target = event.target
    if (target.closest('[data-qmodal-open]')) {
      event.preventDefault()
      openModal(target)
    }
  }, true)

  // Initialize any initially-open modals when the script loads
  initOpenModals()
})()
`
