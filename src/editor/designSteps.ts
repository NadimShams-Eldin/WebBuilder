/** The step chooser's options: the design's own steps, so an imported scale's
 *  names are editable too. Numeric scales sort numerically; a scale with more
 *  steps than the cap keeps its first ones. */
export function stepOptions(steps: Record<string, string>, cap = 50): string[] {
  const keys = Object.keys(steps)
  const numeric = keys.every((key) => /^\d+$/.test(key))
  const ordered = numeric ? keys.sort((left, right) => Number(left) - Number(right)) : keys
  return ordered.slice(0, cap)
}
