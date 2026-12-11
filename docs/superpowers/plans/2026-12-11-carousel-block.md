# Carousel Block Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an accessible carousel block — a container whose children are slides, with prev/next buttons, dot pickers, an optional auto-rotate with a pause control, and a polite live region — rendered as pure HTML/CSS/JS with no new dependencies.

**Architecture:** The carousel follows the Modal/Toggle/Tabs block pattern end to end: a `carousel` NodeType in the interaction group (a CONTAINER_TYPE), a render case in `render.ts` producing the region/controls/slides markup, `carouselCss` in `renderBlocks.ts`, and a small `CAROUSEL_SCRIPT_BODY` in `blockInteractions.ts` injected only when the project contains a carousel (same gate as `hasModal`, including the `pageRuntimeScriptCombos` enumeration the CSP hash generator consumes).

**Tech Stack:** React 19 + TypeScript 6, node:test for unit tests, Playwright for E2E. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-11-carousel-design.md` (the accessibility constraints there are binding: they come from the W3C APG carousel pattern and WCAG 2.2.2).

## Global Constraints

- The output stays pure HTML/CSS/JS: no libraries, no inline `onclick` — activation goes through a single delegated handler like the modal's.
- A project without a carousel keeps byte-identical output and script (regen gate: `npm run csp:check` must stay green after the script enumeration changes).
- Every user-facing string is i18n'd in both `ar` and `en`.
- Every value is sanitized: `interval` is a number within ceilings, in `sanitizeProps`.
- Hidden slides use `hidden` (removed from the accessibility tree), not off-screen positioning.
- Controls never move focus; the pause/play button precedes the rotating content in the tab order.
- Every task ends with the full gate set green: `npm test && npm run test:e2e && npm run lint && npx tsc -b && npx prettier --check . && npm run csp:check && npm run build`.

## Review Focus

- **A project without a carousel**: output bytes and the injected script are byte-identical to today (the regression gate the spec's byte-identity requirement names).
- **A carousel with `interval` unset**: no auto-rotate, no pause button, and the live region still announces manual navigation.
- **`prefers-reduced-motion: reduce`**: rotation never starts and the slide transition is instant — pinned with Playwright's `emulateMedia`.
- **Focus/hover pausing**: rotation stops on `focusin`/`mouseenter` and does NOT resume on `focusout`/`mouseleave` unless the user never pressed pause (hover-only pausing is not the WCAG 2.2.2 mechanism — the button is).
- **Keyboard**: Tab reaches the pause button first, then prev/next, then the dots; activating any control never moves focus.

---

### Task 1: The carousel type, defaults, and schema

**Files:**

- Modify: `src/editor/types.ts` (`'carousel'` in `NODE_TYPE_GROUPS.interaction`, in `CONTAINER_TYPES`)
- Modify: `src/editor/createNode.ts` (`NODE_TYPE_LABELS.carousel = 'كاروسيل'`; `isContainerType` covers it via CONTAINER_TYPES)
- Modify: `src/editor/nodeDefaults.ts` (`carousel: { props: {}, style: {...modal-like frame} }` — no interval by default)
- Test: `src/editor/types.test.ts` (or the nearest existing test for NODE_TYPES/CONTAINER_TYPES) + `src/editor/projectJson.test.ts`

**Interfaces:**

- Consumes: the existing `NodeType`/`CONTAINER_TYPES`/`nodeDefaults` shapes.
- Produces: `NodeType 'carousel'`, `isContainerType('carousel') === true`, `nodeDefaults('carousel')`, and `sanitizeProps` carrying `interval` as a finite integer in `[1, 60]` (absent otherwise).

- [ ] **Step 1: Write the failing tests** — in the types test: `NODE_TYPES` contains `'carousel'`; `isContainerType('carousel')` is true. In `projectJson.test.ts`: an import carrying `props: { interval: 5 }` parses to `5`; `interval: 0`, `interval: 61`, `interval: 'x'`, `interval: 2.5` are dropped (undefined); a node of type `carousel` with children round-trips.
- [ ] **Step 2: Run and verify they fail** — `npm test`.
- [ ] **Step 3: Implement** — add the type to the groups and `CONTAINER_TYPES`; the label in `NODE_TYPE_LABELS`; the defaults entry; and the `interval` sanitization in `sanitizeProps` (mirroring the `open` boolean's placement).
- [ ] **Step 4: Run and verify they pass** — `npm test`; `npx tsc -b` clean.
- [ ] **Step 5: Commit** — `git commit -m "feat(blocks): declare the carousel type, defaults and schema"`

### Task 2: The carousel render and CSS

**Files:**

- Modify: `src/editor/render.ts` (the `case 'carousel'` in the block renderer; the runtime-script gate gains `hasCarousel`)
- Modify: `src/editor/renderBlocks.ts` (`carouselCss` export)
- Modify: `src/editor/blockInteractions.ts` (export `hasCarousel` — walk the tree like `hasModal`)
- Test: `src/editor/render.test.ts` + `src/editor/renderBlocks.test.ts` (or wherever `modalCss` is pinned)

**Interfaces:**

- Consumes: Task 1's type; `translate`, `contentLang`, `escapeAttr`, `escapeHtml`, `classNameFor`, `openTag` from the renderer.
- Produces: the rendered carousel markup (region, controls, slides, live region), `carouselCss`, `hasCarousel(node)`.

- [ ] **Step 1: Write the failing tests** — in `render.test.ts`: a carousel with two slides renders
  - a container carrying `aria-roledescription` = the localized `carousel.label` (a new i18n key added in this task to both locales),
  - two `role="group"` elements with `aria-label` = «1 من 2» / «2 من 2» (the localized `carousel.slide` template),
  - prev/next `<button>`s with the localized `carousel.prev`/`carousel.next` accessible names,
  - one dot button per slide, the first with `aria-current="true"`,
  - a hidden live region whose text is «الشريحة 1 من 2»,
  - the non-first slides `hidden`.
    With `interval: 5`, a pause/play button renders BEFORE the region's rotating content in the markup. In the byte-identity test: a project without a carousel renders exactly as before (existing pins hold). In the CSS test: `carouselCss` scopes every rule under the block's class and hides non-first slides in editor chrome.
- [ ] **Step 2: Run and verify they fail**.
- [ ] **Step 3: Implement** — the render case (structure per the spec's decision list), `carouselCss`, `hasCarousel`, and the two locale files' new keys (`block.carousel`, `carousel.label/prev/next/pause/play/slide`).
- [ ] **Step 4: Run and verify they pass** + `npx tsc -b` clean.
- [ ] **Step 5: Commit** — `git commit -m "feat(blocks): render the accessible carousel structure"`

### Task 3: The carousel script and the injection gate

**Files:**

- Modify: `src/editor/blockInteractions.ts` (`CAROUSEL_SCRIPT_BODY` + the delegated handlers)
- Modify: `src/editor/render.ts` (`pageRuntimeScript` gains the carousel part; `pageRuntimeScriptCombos` includes it)
- Modify: `src/editor/export/site.ts` (`needsSiteScript` covers carousels)
- Regenerate: `npm run csp:generate` (the combos changed)
- Test: `src/editor/interactions.test.ts` (or the script-body test file) + `e2e/design.spec.ts` (no — new `e2e/carousel.spec.ts`)

**Interfaces:**

- Consumes: Task 2's markup and data attributes.
- Produces: `CAROUSEL_SCRIPT_BODY`, the injection gate, and the preview behavior.

- [ ] **Step 1: Write the failing tests** — unit: `pageRuntimeScript` for a carousel project (mode `export`) contains the carousel body and a project with both a modal and a carousel contains both bodies; `needsSiteScript` is true for a carousel project; the combos enumeration covers the carousel part. E2E (`e2e/carousel.spec.ts`, seeded project with a two-slide carousel): in the preview, next shows slide 2 (`hidden` moves), prev wraps from the first to the last, a dot click shows its slide and moves `aria-current`, and the live region's text becomes «الشريحة 2 من 2».
- [ ] **Step 2: Run and verify they fail**.
- [ ] **Step 3: Implement** — the script body: a delegated click handler on `[data-qcarousel]` for prev/next/dots/pause, the show/hide logic (toggle `hidden` + `aria-current`), the live-region text update, the rotation timer with the focus/hover pausing, and the `prefers-reduced-motion` guard (matchMedia) that never starts rotation; wire the gate in `render.ts`, `site.ts`, and run `npm run csp:generate`.
- [ ] **Step 4: Run and verify they pass** — `npm run csp:check` green after the regeneration.
- [ ] **Step 5: Commit** — `git commit -m "feat(blocks): the carousel script and its injection gate"`

### Task 4: Auto-rotate, pause, and reduced motion

**Files:**

- Modify: `src/editor/blockInteractions.ts` (rotation timer + pause/play state)
- Test: `e2e/carousel.spec.ts` (additions)

**Interfaces:**

- Consumes: Task 3's script; Task 1's `interval` prop.
- Produces: the rotation behavior.

- [ ] **Step 1: Write the failing E2E tests** — with `interval: 1` in the seeded project's preview:
  - the visible slide advances after ~1.2s without any interaction,
  - pressing the pause button stops it (the slide stays put for 2s) and the button's accessible name flips to `carousel.play`,
  - focusing an element inside the carousel pauses it and leaving focus does NOT resume it (the pause is sticky until the user presses play again),
  - `page.emulateMedia({ reducedMotion: 'reduce' })` before load: rotation never starts and the pause button still works,
  - the pause button is the first tab stop inside the carousel (Tab order pin).
- [ ] **Step 2: Run and verify they fail**.
- [ ] **Step 3: Implement** — the timer, the pause/play state machine (explicit state beats focus/hover inference), the reduced-motion guard, and the tab-order markup (the pause button already precedes the region per Task 2).
- [ ] **Step 4: Run and verify they pass** + the full E2E suite stays green.
- [ ] **Step 5: Commit** — `git commit -m "feat(blocks): carousel auto-rotate with the pause control"`

### Task 5: The editor field, the canvas, and the closing wave

**Files:**

- Modify: `src/components/propertyFields.ts` or the content-tab fields (an `interval` number field for carousels, seconds)
- Modify: the canvas/render chrome if needed (first-slide-only in edit mode is `carouselCss` + editor chrome — verify, adjust only if the canvas shows all slides)
- Test: `e2e/carousel.spec.ts` (closing tests)

**Interfaces:**

- Consumes: Tasks 1–4.

- [ ] **Step 1: Write the failing E2E tests** — in the editor: inserting a carousel from the blocks palette adds it with two default slide children; selecting it shows the interval field in the content tab; setting it to 5 persists (`qitma-project` carries `interval: 5`); the canvas shows only the first slide.
- [ ] **Step 2: Run and verify they fail**.
- [ ] **Step 3: Implement** — the field and any canvas chrome adjustment.
- [ ] **Step 4: Run and verify they pass**.
- [ ] **Step 5: Run the full gate set on the tree** — every gate green, outputs read.
- [ ] **Step 6: Commit** — `git commit -m "test(blocks): pin the carousel editor flow and close the block"`

---

## Self-Review

**Spec coverage:** the type/schema (Task 1), the structure + CSS + i18n (Task 2), the script + gate + byte-identity (Task 3), the rotation + pause + reduced motion (Task 4), the editor field + canvas + closing pins (Task 5). The deferred items (swipe, show-all, full-screen) are explicit non-goals — no task needed.

**Step scan:** every step names one action with a checkable result; the markup decisions live in Task 2's test assertions (the exact structure), the behavior in Tasks 3–4's E2E, so no step carries a body the tests don't determine.

**Type consistency:** `hasCarousel`/`CAROUSEL_SCRIPT_BODY`/`carouselCss`/`interval` are defined once (Tasks 1–3) and referenced identically afterwards; the i18n keys (`block.carousel`, `carousel.*`) are named once in Task 2 and used verbatim in Task 4.

**Review Focus:** byte-identity (Task 2's existing pins + Task 3's combos), interval-unset (Task 3's E2E), reduced motion (Task 4), focus/hover pausing (Task 4), keyboard/tab order (Task 4).

**Proportion:** the plan is shorter than the code it describes; bodies appear only where the spec fixes a rule (the tab order, the pause state machine).
