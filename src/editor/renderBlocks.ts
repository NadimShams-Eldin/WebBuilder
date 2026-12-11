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

/** The carousel's ready-made look: the controls row, the track, the dots and
 *  the visually-hidden live region. Hidden slides leave the accessibility
 *  tree (the [hidden] display rule), the reduced-motion query drops the
 *  transition, and the focus ring is visible on every control. */
export function carouselCss(cls: string): string {
  return [
    `.${cls} { position: relative; display: block; }`,
    `.${cls}-controls { display: flex; gap: 0.5rem; align-items: center; }`,
    `.${cls}-prev, .${cls}-next, .${cls}-toggle { padding: 0.4rem 0.75rem; font-size: 0.875rem; color: #525252; background-color: #ffffff; border: 1px solid #e5e7eb; border-radius: 0.375rem; cursor: pointer; }`,
    `.${cls}-prev:focus-visible, .${cls}-next:focus-visible, .${cls}-toggle:focus-visible, .${cls}-dot:focus-visible { outline: 2px solid #2563eb; outline-offset: 2px; }`,
    `.${cls}-track { display: block; }`,
    `.${cls}-slide[hidden] { display: none; }`,
    `.${cls}-dots { display: flex; gap: 0.35rem; justify-content: center; padding-block: 0.5rem; }`,
    `.${cls}-dot { inline-size: 0.6rem; block-size: 0.6rem; padding: 0; border: 0; border-radius: 999px; background-color: #cbd5e1; cursor: pointer; }`,
    `.${cls}-dot[aria-current="true"] { background-color: #2563eb; }`,
    `.${cls}-status { position: absolute; inline-size: 1px; block-size: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }`,
    // future-proofing: the slides swap through hidden (display:none), so there is
    // no transition to disable today — the rule stands for the day one is added
    `@media (prefers-reduced-motion: reduce) { .${cls}-slide { transition: none; } }`,
  ].join('\n')
}

/** The modal's ready-made look: a transparent trigger wrapper, a fixed
 *  backdrop that hides itself, the dialog card and its close button. The
 *  close button is pinned to the inline end so RTL and LTR both read right,
 *  and the reduced-motion query drops the transitions. */
export function modalCss(cls: string): string {
  const backdrop = `${cls}-backdrop`
  const dialog = `${cls}-dialog`
  return [
    `span.${cls}-trigger { display: contents; }`,
    `button.${cls}-trigger { display: inline-block; padding: 0; border: 0; background: none; font: inherit; color: inherit; cursor: pointer; }`,
    `.${backdrop} { position: fixed; inset: 0; display: grid; place-items: center; background-color: rgba(0,0,0,0.5); padding: 1rem; z-index: 50; transition: opacity 0.15s ease; }`,
    `.${backdrop}[hidden] { display: none; }`,
    `.${dialog} { position: relative; display: grid; gap: 0.75rem; inline-size: min(30rem, 100%); background-color: #ffffff; color: #171717; border-radius: 0.75rem; padding: 1.25rem; box-shadow: 0 1rem 2rem rgba(0,0,0,0.25); transition: transform 0.15s ease; }`,
    `.${cls}-close { position: absolute; inset-block-start: 0.5rem; inset-inline-end: 0.5rem; inline-size: 1.75rem; block-size: 1.75rem; border: 0; border-radius: 999px; background-color: transparent; color: #525252; font-size: 1rem; cursor: pointer; }`,
    `@media (prefers-reduced-motion: reduce) { .${backdrop}, .${dialog} { transition: none; } }`,
  ].join('\n')
}
