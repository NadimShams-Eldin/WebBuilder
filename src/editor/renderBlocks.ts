/** Built-in CSS for the interactive blocks that need more than the node's own
 *  declarations: the toggle switch and the tabs radio group. Pure functions of
 *  the node's class so render.ts keeps the markup and this file keeps the
 *  looks; no scripts are involved, the interactivity is native CSS. */

/** The switch track, thumb and states. Direction-aware: the thumb moves with
 *  inset-inline-start so RTL pages flip on their own. */
export function toggleCss(cls: string): string {
  const input = `${cls}-switch`
  return [
    `.${input} { -webkit-appearance: none; appearance: none; margin: 0; inline-size: 2.5rem; block-size: 1.4rem; border-radius: 999px; background-color: #cbd5e1; position: relative; cursor: pointer; flex: none; transition: background-color 0.15s ease; }`,
    `.${input}::after { content: ""; position: absolute; inset-block-start: calc((1.4rem - 1rem) / 2); inset-inline-start: 2px; inline-size: 1rem; block-size: 1rem; border-radius: 999px; background-color: #ffffff; transition: inset-inline-start 0.15s ease; }`,
    `.${input}:checked { background-color: #2563eb; }`,
    `.${input}:checked::after { inset-inline-start: calc(100% - 1rem - 2px); }`,
    `.${input}:disabled { opacity: 0.5; cursor: not-allowed; }`,
    `.${cls}-text { user-select: none; }`,
  ].join('\n')
}

/** The tab bar, the hidden radios and one :checked rule per panel, so the
 *  active panel and its tab title highlight without any script. */
export function tabsCss(cls: string, panelCount: number): string {
  const rules = [
    `.${cls}-radio { position: absolute; opacity: 0; pointer-events: none; }`,
    `.${cls}-panel { display: none; }`,
    `.${cls}-bar { display: flex; gap: 0.25rem; border-block-end: 1px solid #e5e7eb; }`,
    `.${cls}-tab { padding: 0.4rem 0.75rem; font-size: 0.875rem; color: #525252; cursor: pointer; border-radius: 0.375rem 0.375rem 0 0; }`,
  ]
  for (let i = 0; i < panelCount; i += 1) {
    rules.push(`.${cls}-radio-${i}:checked ~ .${cls}-panel-${i} { display: block; }`)
    rules.push(
      `.${cls}-radio-${i}:checked ~ .${cls}-bar .${cls}-tab-${i} { color: #2563eb; background-color: #eff6ff; }`,
    )
    rules.push(
      `.${cls}-radio-${i}:focus-visible ~ .${cls}-bar .${cls}-tab-${i} { outline: 2px solid #2563eb; outline-offset: 2px; }`,
    )
  }
  return rules.join('\n')
}
