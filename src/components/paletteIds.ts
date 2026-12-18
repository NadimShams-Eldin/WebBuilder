/** The DOM id of a palette option. The combobox keeps the real focus on the
 *  input and points at the active row with aria-activedescendant, so the row
 *  itself has to carry that id. Both sides build it here, which keeps the
 *  pointer and the option from ever drifting apart. */
export function paletteOptionId(listId: string, commandId: string): string {
  return `${listId}-option-${commandId}`
}
