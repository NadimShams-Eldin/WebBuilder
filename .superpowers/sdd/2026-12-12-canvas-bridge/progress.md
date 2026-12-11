# SDD ledger — 2026-12-12 — finishing the sandboxed canvas (backlog Future Work #2)

## The finding that started this

The editor canvas already runs `sandbox="allow-scripts"` with no
`allow-same-origin` (Future Work #2's headline is done — the evidence
measurement moved to the postMessage bridge in `measureBridge.ts`). But two
features still reach into `iframe.contentDocument`, which that sandbox makes
null, and they degrade **silently**:

1. **Canvas-precise drop hit-testing** (`EditorDnd.tsx`): the guard falls back
   to "drop inside root", so a block dragged onto the middle of a node always
   lands at the end of the root instead of beside that node. The existing E2E
   (`workflows.spec.ts`) drops below all three seeded nodes, where the fallback
   and the precise answer coincide — so the suite stayed green while the
   feature was dead. The test's own comment ("the pointer landed below all
   three nodes") describes precision that is not happening.
2. **Timeline scrub** (`useTimelineScrub.ts`): the guard returns early, so
   moving the playhead poses nothing in the canvas.

## Rulings

- The bridge is the only way in: the sandbox stays as it is (the owner's
  ordered item 2 keeps the hardened posture). Every canvas fact comes through
  postMessage, which `useMeasureClient` already owns.
- The placement logic stays in the parent and stays pure: the canvas replies
  with measured facts (id, container-ness, rect, axis, direction), the parent
  resolves them (`intentFromHit` in `drop.ts`). No geometry in a string.
- The fallback is preserved byte-for-byte (root-inside/vertical/rtl), so the
  behavior of a drop whose reply never arrives is exactly today's.
- `hitTestCanvas` (the DOM-gathering function) moves into the script string and
  is deleted from `drop.ts` — it has no remaining caller, and its DOM gather is
  the part the bridge replaces.

## Tasks

1. Bridge round 2 — hit-test and scrub request/response types, parsers and
   client methods (`measureBridge.ts` + tests).
2. `intentFromHit` + `CanvasHit` in `drop.ts` (pure; `hitTestCanvas` refactored
   onto it, then deleted once the script owns the gather).
3. The canvas script handlers in `render.ts` (`EDITOR_SCRIPT`): hit-test reply
   and scrub/scrub-clear, plus the CSP hash regeneration.
4. `EditorDnd.tsx` drops over the bridge with the old fallback.
5. `useTimelineScrub.ts` scrubs over the bridge.
6. E2E pin that distinguishes precise from fallback (drop onto the top half of
   the first node → `['a2','a1','a3']`), then the full gates.

## Gates (controller-run, never claimed)

`npm test && npm run test:e2e && npm run lint && npx tsc -b && npx prettier --check . && npm run csp:check && npm run build` (+ `npm run test:coverage`, the no-decrease gate).

## Outcome — COMPLETE (2026-12-12, `b3eee6a`)

All six tasks done, each with its test written first (RED confirmed, including
the new E2E: with the bridge disabled it fails, with it enabled it passes —
both directions were run, not assumed):

1. **Bridge round 2** — `measureBridge.ts` carries `hit-test` and `scrub`
   request/response types, `buildHitTestRequest`/`buildScrubRequest`/`buildClearScrubRequest`,
   `parseHitTestResponse` (shape-checked: a malformed rect is refused, so a
   broken reply never becomes a broken drop), and `client.hitTest`. A reply
   settles only a request of its own type — the first run of the tests caught
   a real collision (a `measure` answer resolving a hit-test promise) and the
   pending map now records the kind.
2. **`intentFromHit`** in `drop.ts`: pure, the parent decides, the canvas
   measures. `drop.test.ts` covers before/after/inside, the measured axis and
   direction, and the root fallback. `hitTestCanvas` deleted afterwards (its
   gather is what the bridge replaces), with its barrel export.
3. **Canvas script** — `render.ts` answers `hit-test` with the measured facts
   and applies `scrub`/`scrub-clear` inline (tracking exactly the props it
   applied). CSP hashes regenerated (the editor script changed).
4. **`EditorDnd`** drops over the bridge through `canvasDrop.ts`: one ask in
   flight, the resolved intent published to the indicator, the latest kept for
   the drop, and the old root fallback preserved for a reply that has not
   landed (a drag that ends before the answer keeps today's behavior).
5. **Timeline scrub** — `useTimelineScrub` posts `scrubInlineStyle` poses
   (frozen animation/transition + the interpolated opacity/transform, kebab
   keys for `setProperty`) and clears them on close/unmount; `timeline.ts`
   gained the pure `scrubInlineStyle` with its tests.
6. **E2E pin** — `workflows.spec.ts` drags the last outline row onto the first
   node's top quarter and asserts `['a3','a1','a2']`. The earlier canvas-drop
   test drops below all three nodes, where the fallback and the precise answer
   coincide — that blind spot is why the feature could die quietly; the new
   test cannot be satisfied by the fallback.

Final gates: unit green · E2E 100/100 · lint 0 · tsc 0 · prettier clean ·
csp in sync · build ok · coverage 97.09% lines / 83.73% branches / 94.62%
functions (no-decrease gate passed). Pushed to `main`; CI verified next.