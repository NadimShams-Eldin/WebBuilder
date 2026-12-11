import type { Node } from './types.ts'

export function hasModal(node: Node): boolean {
  if (node.type === 'modal') return true
  for (const child of node.children) {
    if (hasModal(child)) return true
  }
  return false
}

export function hasCarousel(node: Node): boolean {
  if (node.type === 'carousel') return true
  for (const child of node.children) {
    if (hasCarousel(child)) return true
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

  // Initialize any initially-open modals when the script loads
  initOpenModals()
})()
`

export const CAROUSEL_SCRIPT_BODY = `(function () {
  // The carousel: prev/next/dots through one delegated click handler, the
  // live region updated as text, rotation pausable three ways — the button
  // (the WCAG 2.2.2 mechanism), focus, and hover — and never started under
  // prefers-reduced-motion. Leaving focus or hover does NOT resume it: the
  // resume is the user's to request through the button.
  function carousel(root) {
    // scoped to this region's own slides and dots: a nested carousel must not
    // be counted or hijacked by the outer one
    var track = root.querySelector(':scope > [class$="-track"]')
    var slides = track ? track.querySelectorAll(':scope > [data-qcarousel-slide]') : []
    var dots = root.querySelectorAll(':scope > [class$="-dots"] > [data-qcarousel-dot]')
    var status = root.querySelector('[data-qcarousel-status]')
    var toggle = root.querySelector('[data-qcarousel-toggle]')
    var total = slides.length
    var index = 0
    var timer = null
    var interval = toggle ? Number(toggle.getAttribute('data-qcarousel-interval')) : 0
    var reduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches

    // The timer IS the state: the button's label always tells the truth about
    // the motion, whatever stopped it — the button, focus, or hover.
    function isRotating() {
      return timer !== null
    }

    function setLabel() {
      if (!toggle) return
      var parts = (toggle.getAttribute('data-qcarousel-label') || '').split('|')
      toggle.textContent = isRotating() ? parts[0] : parts[1]
    }

    // APG: while the carousel rotates on its own the announcements would
    // interrupt the user, so the region is off; the moment motion stops it
    // turns polite and announces the held slide.
    function setLive() {
      if (!status) return
      status.setAttribute('aria-live', isRotating() ? 'off' : 'polite')
    }

    function announce(next) {
      if (!status) return
      var template = status.getAttribute('data-qcarousel-template')
      if (template) {
        status.textContent = template
          .replace('{current}', String(next + 1))
          .replace('{total}', String(total))
        return
      }
      // no template: the localized text ("الشريحة 1 من 2") — swap the numbers
      status.textContent = status.textContent.replace(
        /\d+(\s*\S+\s*)\d+/,
        String(next + 1) + '$1' + total,
      )
    }

    function show(next) {
      index = (next + total) % total
      for (var i = 0; i < total; i++) {
        if (!slides[i]) continue
        if (i === index) slides[i].removeAttribute('hidden')
        else slides[i].setAttribute('hidden', '')
      }
      for (var d = 0; d < dots.length; d++) {
        if (!dots[d]) continue
        if (d === index) dots[d].setAttribute('aria-current', 'true')
        else dots[d].removeAttribute('aria-current')
      }
      announce(index)
    }

    function stop() {
      if (timer) {
        window.clearInterval(timer)
        timer = null
      }
      setLabel()
      setLive()
    }

    function start() {
      if (!interval || reduced) return
      stop()
      timer = window.setInterval(function () {
        show(index + 1)
      }, interval * 1000)
      setLabel()
      setLive()
    }

    root.addEventListener('click', function (event) {
      var target = event.target
      if (!target || target.nodeType !== 1) return
      // a nested carousel's controls belong to the nested carousel
      if (target.closest('[data-qcarousel]') !== root) return
      if (target.closest('[data-qcarousel-toggle]')) {
        // the button controls the motion: one press starts, one press stops
        if (isRotating()) stop()
        else start()
        return
      }
      var prev = target.closest('[data-qcarousel-prev]')
      if (prev) {
        show(index - 1)
        return
      }
      var next = target.closest('[data-qcarousel-next]')
      if (next) {
        show(index + 1)
        return
      }
      var dot = target.closest('[data-qcarousel-dot]')
      if (dot) show(Number(dot.getAttribute('data-qcarousel-dot')))
    })

    // focus and hover pause rotation and never resume it on their own — and
    // the button reports the pause, so it reads "Play" and one press resumes
    root.addEventListener('focusin', function () {
      stop()
    })
    root.addEventListener('mouseenter', function () {
      stop()
    })

    show(0)
    if (!reduced) start()
    else setLabel()
  }

  function init() {
    var roots = document.querySelectorAll('[data-qcarousel]')
    for (var i = 0; i < roots.length; i++) carousel(roots[i])
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init)
  } else {
    init()
  }
})()
`
