import { useEffect, type RefObject } from 'react'
import { tabWrapTarget } from './dialogFocus.ts'

/** Every element that can hold the focus inside a dialog. The tabindex=-1
 *  ones (the listbox options) are filtered out by their tabIndex below. */
const FOCUSABLE_SELECTOR = 'a[href], button, input, select, textarea, [tabindex]'

function tabbablesIn(dialog: HTMLElement): HTMLElement[] {
  return [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)].filter(
    (element) =>
      element.tabIndex >= 0 &&
      !element.hasAttribute('disabled') &&
      element.getClientRects().length > 0,
  )
}

/**
 * The three halves of the APG dialog pattern: the dialog takes the focus when
 * it opens, keeps the Tab inside while it is open, and hands the focus back
 * to the opener when it closes. The opener is whatever held the focus at the
 * moment the dialog appeared.
 */
export function useDialogFocus(dialogRef: RefObject<HTMLElement | null>, active = true) {
  useEffect(() => {
    const dialog = active ? dialogRef.current : null
    if (!dialog) return
    const opener =
      document.activeElement instanceof HTMLElement && document.activeElement !== document.body
        ? document.activeElement
        : null
    const tabbables = tabbablesIn(dialog)
    ;(tabbables[0] ?? dialog).focus()

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return
      const list = tabbablesIn(dialog)
      if (list.length === 0) {
        event.preventDefault()
        dialog.focus()
        return
      }
      const target = tabWrapTarget(list, document.activeElement, event.shiftKey)
      if (!target) return
      event.preventDefault()
      const element = target === 'first' ? list[0] : list[list.length - 1]
      element.focus()
    }
    document.addEventListener('keydown', onKeyDown, true)
    return () => {
      document.removeEventListener('keydown', onKeyDown, true)
      if (opener && opener.isConnected) opener.focus()
    }
  }, [dialogRef, active])
}
