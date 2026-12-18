# Security Requirements

## Threat Model

Project JSON is untrusted input. It can arrive from a file import, a `#q=` share link, or `localStorage`. A malicious project must never execute script in the editor or in the share viewer, and must never read another origin's data.

## Input Validation

- Validate every project through `sanitizeProject` / `parseProjectJson` before use.
- Restrict node types to `NODE_TYPES`; restrict input types, button types, form methods, and link targets to their allowlists.
- Restrict CSS **properties** with `cssWhitelist.ts`; also restrict CSS **values**. Reject `;`, `{`, `}`, `<`, `>`, backslashes, control characters, and oversized values.
- Allow only safe URL schemes:
  - Links: `http:`, `https:`, `mailto:`, `tel:`, `#`, relative paths, `page:`, `asset:`.
  - Media: `http:`, `https:`, `data:image/*`, `asset:`, relative paths.
  - Reject `javascript:`, `vbscript:`, and non-image `data:` URLs.
- Treat `theme.fontFamily`, colors, and every `NodeStyle` value as untrusted.

## Rendering and Iframes

- Escape text and attributes with `escapeHtml` / `escapeAttr`; never interpolate raw project text into HTML.
- Never write raw project values into `<style>` without sanitization.
- For untrusted share projects, do not combine `allow-scripts` with `allow-same-origin` in the iframe `sandbox`.
- Validate `event.source` (and origin where available) for every `message` event used for canvas selection/navigation.
- Do not use `targetOrigin: '*'` when the parent origin is known.

## Storage and Data Protection

- Never store passwords, tokens, or API keys in the project or `localStorage`.
- `localStorage` is limited (~5MB). Assets are stored as data URLs (max 1.5MB each); handle quota failures explicitly and never fail silently.
- Do not log project contents or personal data to the console.

## Dependencies

- Run `npm audit` before releases and after dependency upgrades.
- Patch high/critical vulnerabilities in the current cycle; do not merge with a known high vulnerability.

## Verified Controls (2026-12)

Closed with tests (unit + browser) — do not reintroduce:

- CSS/theme/URL sanitization and node-id validation on import and render (A1): `src/editor/sanitize.ts` is the single gate; a hostile `#q=` link renders no script, and node ids cannot break out of `class` or CSS selectors.
- The share viewer runs without `allow-same-origin`, and every `message` consumer validates `event.source` (A1/E2); the editor canvas moved to a message bridge and no longer requests same-origin at all (E2).
- Share payloads are bounded on both ends: `MAX_SHARE_HASH_LENGTH` on the hash and `MAX_SHARE_DECODED_BYTES` on decompression, so a gzip bomb returns `null` instead of freezing the tab (B3).
- Autosave failures surface in the status bar with an export action (A2); publishing never deletes an existing site to make room (E10).
- `npm audit --omit=dev` reports 0 vulnerabilities (release acceptance gate). A full `npm audit` may be recorded as supplemental evidence only.
- Production image sends nosniff, Referrer-Policy, Permissions-Policy, `X-Frame-Options SAMEORIGIN` and a CSP (B4); `script-src` is hash-pinned with no `'unsafe-inline'` (hashes generated from the renderer's own scripts), and `style-src` keeps `'unsafe-inline'` for the shell's dynamic inline styles — the remaining item, deferred by the owner on 2026-12-12 (see `tasks/BACKLOG.md` Future Work #3).
- Import, export, and local upload use the same bounded `isSafeAsset()` gate, which rejects scripted-element and event-handler shapes including UTF-8/UTF-16 BOM forms. This is not a complete SVG/XML sanitizer; `readFileAsAsset()` calls the guard on every local upload, and a rejected replacement preserves previous asset bytes and name (W1, W2).
- Import sets and persists `projectTrusted: false` on the first write. Persisted trust requires `trustVersion === 1`; legacy/unknown sessions retain content but fail closed. Local project/demo trust is persisted atomically with the first write (Task 10).
- Error boundaries surface render, async, and event-handler failures (D3: `4002ca5`, `96c9b76`).

## Do / Don't

| Do                                               | Don't                                          |
| ------------------------------------------------ | ---------------------------------------------- |
| Sanitize values and URL schemes                  | Whitelist property names only                  |
| Escape every attribute                           | Build HTML with raw template values            |
| Use an opaque-origin sandbox for shared projects | Grant `allow-same-origin` to untrusted content |
| Verify `event.source`                            | Trust `event.data.source` alone                |
| Surface storage failures                         | Swallow quota errors                           |
