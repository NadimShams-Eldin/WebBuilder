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
- **Stages:** `npm ci` → `npm run test:coverage` → `npm run lint` → `npx tsc -b` → `npm run build` → `npm audit --omit=dev` → `npx playwright install --with-deps chromium` → `npm run test:e2e`
- Format gate (`npx prettier --check .`) joins CI with D1.

## Containerization

- **Dockerfile:** multi-stage — `node:22-alpine` build, `nginx:1.27-alpine` runtime.
- **Compose:** `docker-compose.yml`, port `8080:80`, `restart: unless-stopped`.
- **Nginx config:** `docker/nginx.conf`; SPA fallback to `index.html`, immutable caching for `/assets/`.
- Security headers live in `docker/security-headers.conf` and are included from `docker/nginx.conf` at the server level AND inside `location /assets/` (nginx does not inherit add_header when a location defines its own). The CSP keeps `'unsafe-inline'` for scripts and styles because the canvas and the share viewer generate srcdoc documents that inherit the policy; replacing it with nonces/hashes is Future Work (B4).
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
