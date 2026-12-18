/** Where a Tab press inside a modal dialog has to land. The browser's own
 *  order is fine in the middle of the list; only the two ends wrap around,
 *  and a focus that escaped the dialog is pulled back in. */
export function tabWrapTarget(
  tabbables: readonly unknown[],
  active: unknown,
  shift: boolean,
): 'first' | 'last' | null {
  if (tabbables.length === 0) return null
  const index = tabbables.indexOf(active)
  if (index === -1) return shift ? 'last' : 'first'
  if (!shift && index === tabbables.length - 1) return 'first'
  if (shift && index === 0) return 'last'
  return null
}
