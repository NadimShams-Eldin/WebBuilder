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

## Current Gaps (fix in Wave A)

- Raw CSS values can break out of `<style>` (task A1).
- The share viewer uses `allow-scripts allow-same-origin` (task A1).
- `postMessage` uses `'*'` and the parent checks only a `source` string (task A1).
- Autosave ignores quota failures (task A2).
- `npm audit` reports one high Vite advisory (task A3).

## Do / Don't

| Do                                               | Don't                                          |
| ------------------------------------------------ | ---------------------------------------------- |
| Sanitize values and URL schemes                  | Whitelist property names only                  |
| Escape every attribute                           | Build HTML with raw template values            |
| Use an opaque-origin sandbox for shared projects | Grant `allow-same-origin` to untrusted content |
| Verify `event.source`                            | Trust `event.data.source` alone                |
| Surface storage failures                         | Swallow quota errors                           |
