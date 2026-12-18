# Deployment Conventions

## Environments

| Environment | Purpose                | URL / Access            | Deploy Method               |
| ----------- | ---------------------- | ----------------------- | --------------------------- |
| Local       | Development            | `http://localhost:5173` | `npm run dev` / `start.bat` |
| Preview     | Production build check | `http://localhost:4173` | `npm run preview`           |
| Docker      | Self-hosted production | `http://localhost:8080` | `docker compose up --build` |

## CI/CD Pipeline

- **Platform:** GitHub Actions
- **Config:** `.github/workflows/ci.yml`
- **Node:** 22 (project requires 22.12+)
- **Stages:** `npm ci → npm run csp:check → npm run format:check → npm run test:coverage → npm run lint → npx tsc -b → npm run build → npm audit --omit=dev → npx playwright install --with-deps chromium → npm run test:e2e`
- Format gate (`npm run format:check`) joins CI with D1 and covers `.cursor/rules/*.mdc` with the Markdown parser.
- The workflow also has mandatory `image` and `policy` jobs; Docker is optional locally.

## Containerization

- **Dockerfile:** multi-stage — `node:22-alpine` build, `nginx:1.27-alpine` runtime.
- **Compose:** `docker-compose.yml`, port `8080:80`, `restart: unless-stopped`.
- **Nginx config:** `docker/nginx.conf`; SPA fallback to `index.html`, immutable caching for `/assets/`.
- Security headers live in `docker/security-headers.conf` and are included from `docker/nginx.conf` at the server level AND inside `location /assets/` (nginx does not inherit add_header when a location defines its own). `script-src` carries no `'unsafe-inline'`: the hashes are generated from every script the renderer can emit (`npm run csp:generate`, checked in CI). `style-src` still keeps `'unsafe-inline'` because the shell writes ~40 inline style attributes for the canvas overlays' dynamic geometry (values change every frame, so they cannot be hashed or nonced) and the srcdoc documents carry their styles in `<style>` elements whose content is the user's own; the owner chose the scoped route on 2026-12-13 and the browser experiment disproved it: an iframe’s `csp` attribute can only tighten a nested context, never relax the parent’s policy, so the frames’ generated `<style>` elements cannot survive any parent policy that blocks them (only the shell’s inline-style rewrite, or accepting `'unsafe-inline'` for styles, remains). The closeable half is the verification: the `policy` job boots the built app in the served container in a real browser and proves zero violations, so any future policy change is proven before merge. Base images are pinned by digest in the `Dockerfile` and the CI image job builds and serves the image on every push (the only verifiable build this repo has): a digest refresh is proven by that job, so `node:22-alpine` was refreshed to the current tag on 2026-12-12 with a green build (nginx already matched its tag).
- Pin base image versions; prefer digests for release builds.

## Release Process

- **Version strategy:** semantic versioning. `package.json` is now `1.0.0` (v1, task D2), and every exported/saved project carries `version: 1` (`PROJECT_JSON_VERSION`); files with a higher version are rejected with `unsupported-version`. Deprecated components are documented in `docs/DEPRECATIONS.md` and must not be deleted without the owner.
- **Changelog:** conventional commits; add release notes when tagging.
- **Rollback:** redeploy the previous image tag or revert the release commit.

## Environment Variables

- None today. All state is client-side (`localStorage`).
- Do not introduce secrets into the static bundle. A future backend must supply secrets through environment variables, never `VITE_*` values that ship to the browser.

## Do / Don't

| Do                                  | Don't                                           |
| ----------------------------------- | ----------------------------------------------- |
| Build once, serve the same artifact | Build a different bundle per environment        |
| Keep nginx SPA fallback             | Break deep links on refresh                     |
| Add cache headers for hashed assets | Cache `index.html` long-term                    |
| Pin Node 22.12+ in CI and docs      | Claim Node 20 support while tests require 22.6+ |
