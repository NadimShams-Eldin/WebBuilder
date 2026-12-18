# Agent Environment

> Guide for executing development tasks on **Qitma (قطمة) — WebBuilder**.

## Quick Start

```
1. Open tasks/BACKLOG.md
2. Pick a task and create a branch
3. Follow the task's implementation steps
4. Write tests as specified
5. Run quality checks
6. Commit, push, and create PR
7. Mark task as completed in BACKLOG.md
```

Read `.ai/rules/` before changing code. The rules are the single source of truth for conventions; this file only explains the workflow.

---

## Step-by-Step Workflow

### Step 1 — Pick a Task

Open `tasks/BACKLOG.md`. Pick any `[ ]` task whose dependencies are all `[x]`.

- Wave A is critical; do not start B–D before A unless the task explicitly has no A dependency.
- `D1` must be last: it reformats every file.
- `D2` and `D3` can run in parallel after `D1`.

### Step 2 — Create a Branch

| Priority       | Prefix                 |
| -------------- | ---------------------- |
| Critical       | `hotfix/`              |
| High (bug)     | `fix/`                 |
| High (feature) | `feat/`                |
| Medium         | `feat/` or `refactor/` |
| Low            | `chore/`               |

```bash
git checkout -b hotfix/a1-secure-untrusted-rendering
```

Use the branch name from the task file.

### Step 3 — Implement

Follow the task's Implementation steps. While coding:

- Keep functions under **120 lines**
- Keep files under **700 lines** (new files; existing hotspots must not grow)
- Keep nesting under **4 levels**
- Keep function parameters under **4**
- Add doc comments on public APIs and non-obvious security/persistence logic
- Use Prettier on changed files; never format unrelated files in a feature PR
- If you encounter ambiguity: **STOP and ask the user**

Do not delete components, files, or docs without explicit owner approval. Document deprecations in `docs/DEPRECATIONS.md` instead.

### Step 4 — Write Tests

Follow the task's Testing Requirements. Test quality rules:

- One behavior per test
- Test names: `should {expected behavior} when {condition}`
- Tests must be deterministic — no randomness, no `Date.now()` without injection
- Tests must be isolated — no shared state, no execution order dependencies
- Mock external I/O only — never mock business logic
- Security fixes must assert that the malicious output is absent/neutralized
- No flaky tests; use Playwright auto-waiting, never `waitForTimeout`

### Step 5 — Run Quality Checks

```bash
npm run format:check       # after D1; before that use npx prettier --check on changed files
npm run lint               # zero new warnings; six inherited warnings remain
npx tsc -b                 # zero errors (includes tests after B1)
npm run build              # must pass
npm test                   # 571 unit tests
npm run test:coverage      # after B2; no decrease (floors: 97.24/85.13/94.73)
npm run test:e2e           # after C1 (121 tests)
npm audit --omit=dev       # 0 vulnerabilities (release acceptance gate)
```

**All applicable checks must pass before committing.** Do not skip a check because it is slow; if a check does not exist yet, note the task that adds it.

### Step 6 — Commit

```bash
git add <changed-paths>
git commit -m "fix(a1): sanitize css values and isolate share viewer

Task A1 from tasks/BACKLOG.md"
```

Commit message format: `<type>(<scope>): <subject>` — imperative mood, ≤ 72 chars. Types: `feat`, `fix`, `refactor`, `test`, `chore`, `docs`, `perf`, `ci`.

### Step 7 — Push and Create PR

```bash
git push -u origin hotfix/a1-secure-untrusted-rendering
```

PR title: `<type>(<scope>): brief description`

PR body must include:

- Task ID and link
- What changed and why
- Verification commands run and their results
- Bundle/coverage before/after when relevant
- Screenshots for UI changes (if available)

### Step 8 — Update BACKLOG.md

Change the task status from `[ ]` to `[x]` in `tasks/BACKLOG.md`.

---

## PR Review Checklist

| Category          | Check                                                                                       |
| ----------------- | ------------------------------------------------------------------------------------------- |
| **Correctness**   | Solves the stated goal? Edge cases handled?                                                 |
| **Security**      | Untrusted project data sanitized? No `allow-same-origin` for untrusted content? No secrets? |
| **Code quality**  | Functions within length limit? Nesting within limit? No new complexity hotspots?            |
| **Testing**       | Tests cover the change? Regression test for bugs? Coverage maintained?                      |
| **Standards**     | Linter passes? Formatter passes? Type checker passes?                                       |
| **Documentation** | Public APIs documented? Complex logic has "why" comments? Docs match behavior?              |
| **Scope**         | Files changed match the task Scope? No drive-by refactors?                                  |

---

## Guardrails

### When to STOP

- **Ambiguity:** If a task's requirements are unclear, stop and ask the user
- **Scope creep:** If you discover additional work, create a new task — don't expand the current one
- **XL task:** If implementation will exceed 8 files or 500 lines, stop and split the task first
- **Test failure:** If existing tests break, fix them before continuing
- **Security regression:** If a fix weakens isolation (e.g. adds `allow-same-origin`), stop
- **Deletion:** If a task seems to require deleting a component/file, stop and get explicit approval

### Hard Rules

- Every PR must pass all applicable quality gates
- Never suppress a linter warning without a comment explaining why
- Never decrease test coverage
- Never commit secrets, tokens, or credentials
- Never commit with failing tests
- Never trust imported JSON, `#q=` payloads, or `localStorage` without sanitization
- Keep `src/editor/render.ts` the single source of truth for generated HTML/CSS/JS
- Do not mix editor preferences (`qitma-layout`, `qitma-chrome`) into the project object
- Arabic UI is RTL; exported `lang`/`dir` must match the project, not the editor locale

### Exceptions

- **D1 (Prettier normalization):** the only approved task with a mechanical diff larger than 8 files. Hand-edited files are limited to `.prettierrc.json`, `.prettierignore`, `.gitattributes`, `package.json`, `.github/workflows/ci.yml`, and the three `.ai/rules/` files listed in its Scope; everything else is `prettier --write` output. Review with `git diff -w`.
- **D2 (deprecated components):** documented `AppHeader`, `PageSwitcher`, and `ProjectIO`; deletion was subsequently completed in `b2247e2` after explicit owner approval.
- **S4 (Release readiness and trust contracts):** Stage 4 implementation and governance; final acceptance is Task 16; does not claim report, PR, remote jobs, or clean checkout have passed.

---

## Project Commands

| Action              | Command                                   |
| ------------------- | ----------------------------------------- |
| Dev server          | `npm run dev`                             |
| Build               | `npm run build`                           |
| Unit tests          | `npm test`                                |
| Coverage (after B2) | `npm run test:coverage`                   |
| E2E (after C1)      | `npm run test:e2e`                        |
| Lint                | `npm run lint`                            |
| Type check          | `npx tsc -b`                              |
| Format (after D1)   | `npm run format` / `npm run format:check` |
| Preview production  | `npm run preview`                         |
| Docker              | `docker compose up --build`               |

Requires Node **22.12+**.

---

## Task Map

| Wave | Focus                  | Tasks          |
| ---- | ---------------------- | -------------- |
| A    | Security & data safety | A1, A2, A3     |
| B    | Quality gates & limits | B1, B2, B3, B4 |
| C    | Scalability & docs     | C1, C2, C3, C4 |
| D    | Cleanup                | D1, D2, D3     |

See `tasks/BACKLOG.md` for status, dependencies, and Future Work.
