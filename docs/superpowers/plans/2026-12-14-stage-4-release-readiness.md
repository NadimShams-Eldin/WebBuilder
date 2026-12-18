# Stage 4 — Release Readiness and Trust Model Completion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the accepted Stage 3 working tree into reviewable commits, close the remaining lint/format/trust gaps, and prove the resulting PR through remote CI, a production-image job, and clean checkouts.

**Architecture:** Preserve the inherited dirty index and worktree as external binary evidence before changing the index, then attribute every inherited path to one explicit commit. Keep `isSafeAsset()` as the bounded asset-safety gate, add a versioned persisted-trust envelope, and place local trust transitions inside the same synchronous `commit()` patch that performs the first persistence write. Publish one PR; distinguish its implementation release candidate (RC) from the final docs-only report commit so CI evidence never depends on a commit that contains its own result.

**Tech Stack:** React 19, Vite 8, TypeScript 6 strict, Zustand 5, Node `node:test` 22.12.0, Playwright 1.65, oxlint 1.81, Prettier 3.9, GitHub Actions, Docker/nginx.

**Spec:** `docs/superpowers/specs/2026-12-14-stage-4-release-readiness-design.md`

## Global Constraints

- Work on `feat/a11y-editor-chrome-2026-12-12`; the Stage 4 starting HEAD is `e52ad79`. Do not create a worktree because the approved scope depends on the inherited uncommitted work.
- The accepted inherited inventory was `total=76`: `M=58`, `AM=1`, `??=17`. The pre-planning-commit inventory is `total=78` because this design and plan add two untracked paths. `AM src/editor/projectIds.ts` contains both an index version and a later working-tree version; preserve both as standalone external blobs before changing the index.
- Git history receives only the final working-tree `projectIds.ts` blob (`a50a2808e0e85a8fbb1033ad52eba0d033225975`). The obsolete index blob (`352abfb4f558cb629013a46a3a6c563b7d9f08f0`) remains recoverable from the external snapshots. If the owner requires both blobs in history, amend the design and this plan before staging; do not improvise a history policy during execution.
- Never use `git add -A`, `git reset --hard`, `git clean`, force-push, rebase, squash, or automatic merge. Stage explicit paths only.
- Commits and one PR are authorized. Merging the PR is a separate owner decision.
- Keep `probe-timeline.mjs` and `timeline-shot.png` untracked and intact. Do not commit, move, rename, or delete them.
- Node must be exactly `22.12.0` for Stage 4 acceptance measurements; CI uses `.nvmrc`. The locally installed Node 24 is not acceptance evidence because Node 22.12 and Node 24 compute different coverage percentages. Add no dependency and do not change `package-lock.json`.
- TDD is mandatory for behavioral changes: observe the focused test fail on unchanged production, implement the minimum change, then observe it pass. An expected-RED step must assert the exact exit code and a decisive test/output pattern; “any nonzero exit” is not evidence.
- Every native command in a quality, Git, GitHub, or release block runs through the external `guard.ps1` interface. The guard captures command text, working directory, stdout, stderr, exit code, log hashes, and assertion metadata. A later successful command must never mask an earlier failure.
- The exact final Stage 4 floors are `97.24% lines / 85.13% branches / 94.73% functions`, at least `550` passing unit tests, and at least `121` passing E2E tests. Compare coverage after rounding raw event percentages to two decimals; Node CLI decimal thresholds are integers and are only a coarse fail-fast gate.
- Intermediate inherited snapshots use the explicit `intermediate` profile derived from the minimum observed C1 values (`535` unit tests, `98.29% lines / 87.36% branches / 95.27% functions`) and their measured E2E inventory: C1 `113`, C2 `117`, and C3–C7 `121`. Repeated Node 22.12 runs showed C1 branch coverage in `87.36–87.38%`: the event summary alternated between `3525/4035` and `3525/4034` covered/total branches because `persist.ts:39` was reported as an extra uncovered branch entry in some runs. The floor uses the observed minimum, while the gate records each actual value. Later inherited snapshots C2–C7 must not worsen those intermediate floors; the Stage 4 implementation uses the separate final floors and does not claim the final `550+` unit acceptance floor from an inherited snapshot.
- The acceptance audit gate is `npm audit --omit=dev`, matching the approved CI order. A full `npm audit` may be recorded as a supplemental local check, but it is not silently substituted for the approved production-dependency gate. Task 13 must amend `.ai/rules/project.md` and `.ai/rules/security.md` to state this same scope so repository policy does not contradict the release gate.
- The attribution matrix records a raw SHA-256 and expected Git blob for every one of the `74` inherited paths. Approval hashes live in a detached sidecar, never inside the file whose hash they record.
- The approved design requires explicit owner approval before the design and plan enter Git history. Task 1 freezes the inherited state without committing the planning files; Task 2 builds and approves the attribution matrix, then creates the docs-only planning commit and restores the empty-index boundary for Task 3.
- Functions introduced or materially changed by Stage 4 stay within 120 lines, 4 parameters, 4 nesting levels, and cyclomatic complexity 10. Existing functions are not grandfathered by this plan: the Stage 4 delta is compared with the post-inherited-work baseline and may not worsen a metric. Every `src/` and `e2e/` file stays at or below 700 lines.
- `src/editor/render.ts`, `src/editor/canvasScripts.ts`, `src/components/useCanvasMessages.ts`, `src/components/canvasFrameRole.ts`, and the emitted `EDITOR_SCRIPT`, `PREVIEW_SCRIPT`, and `CAROUSEL_SCRIPT_BODY` bytes are protected after the inherited-work commits. Capture that baseline after Task 4 and compare it before acceptance.
- W1 remains a bounded local-name=`script` and event-handler detector, not a complete SVG/XML sanitizer. Never describe the local-upload guard as complete SVG safety.
- Legacy sessions fail closed: content remains, but `trusted:true` is honored only with `trustVersion === 1`.
- The remote `image` and `policy` jobs are mandatory release evidence. A local Docker build is optional and must not block acceptance when the remote jobs pass.
- The Stage 4 report proves the RC. Final PR-head CI and clean-checkout results live in GitHub PR metadata and the external Stage 4 ledger, avoiding an impossible self-referential report claim.

## Review Focus

1. **Legacy session with `trusted:true` but no version:** retain the complete sanitized project and active page, but load it as untrusted; an unknown version must also fail closed.
2. **First persistence write after a local project or demo replaces an untrusted project:** runtime trust and the first stored JSON must both be `true` in the same transition; undo/redo must never promote trust.
3. **Local SVG upload encoded as UTF-8 or UTF-16LE/BOM:** reject scripted content before it enters the asset library; benign SVG and PNG remain accepted.
4. **Rejected replacement upload:** retain the previous asset bytes, name, and MIME type instead of partially replacing or deleting the old asset.
5. **Mixed inherited working tree:** every inherited path must have one commit owner, shared Canvas paths must form buildable atomic snapshots, no owner change may disappear, and both `src/editor/projectIds.ts` blobs must remain externally recoverable.

---

## File Map

### Approved planning and release evidence

- `docs/superpowers/specs/2026-12-14-stage-4-release-readiness-design.md`: approved product and delivery contract.
- `docs/superpowers/plans/2026-12-14-stage-4-release-readiness.md`: this executable plan.
- `docs/PROJECT_REVIEW-2026-12-14.md`: new Stage 4 evidence report; records RC implementation evidence and bounded residuals.
- `C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-sdd\progress.md`: external task ledger and final PR-head evidence.

### External evidence helpers

All helpers live under `C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-sdd\` and are not repository files:

- `guard.ps1`: logged native-command runner, exact-set assertions, Node 22.12 runtime isolation, inherited/clean-checkout gate, and deterministic GitHub-run selection.
- `stage4-coverage-reporter.mjs`: custom Node test reporter that reads `test:summary` and `test:coverage` events and enforces exact Stage 4 floors/counts.
- `complexity.mjs`: TypeScript-AST comparison of the Stage 4 delta against the post-inherited-work baseline.
- `trust-fixtures.mjs`: TypeScript-AST check that every intentional `trusted:true` fixture has `trustVersion: 1` in the same object literal.
- `evidence\<scope>\`: raw command logs and JSON metadata.

Materialized helper hashes at plan revision time:

```text
D84AC1160CBA817BF38455C1EC99BC4192A6C33E52F2194C1C8F8BFDC8B6FCCC  guard.ps1
31AA73263DAA5209B3FFBA30AABA6962A16A847E3E260D2B8D71E00419A9E044  guard.tests.ps1
7660592FE339B8911F37E3B1754BBD38F3DDB66F4A701E06DFF095F50F010E74  stage4-coverage-reporter.mjs
CDCE274EDE00128BC10FA9542394C31BAEFB8127A84A2CBCEAA65CF47ECB34D4  complexity.mjs
0EE2E259EE63B67524EA9D39B438CA00EADE1122C3794EB428EFA7A3FC15B66C  trust-fixtures.mjs
```

These hashes are the revised helper set observed on `2026-12-16`; `guard.tests.ps1` is the executable contract for the helper. If a helper must change again, update its hash in this plan and the external ledger before using it as evidence.

### Quality gates

- `src/editor/designSteps.ts`: pure `stepOptions()` implementation, separated from the React component module.
- `src/editor/designSteps.test.ts`: characterization tests for numeric ordering, named ordering, and the cap.
- `src/components/DesignPanelSections.tsx`: imports `stepOptions()` from the pure module and exports components only.
- `src/editor/blockInteractions.ts`: lint-only source cleanup that preserves the emitted carousel script bytes.
- `e2e/canvasMeasurement.spec.ts`, `e2e/typing.spec.ts`, `src/editor/projectJson.test.ts`: the three inherited files normalized by Prettier.
- `scripts/stage4-coverage-reporter.mjs`: repository copy of the externally probed coverage gate.
- `package.json`: owns `lint`, `format`, `format:check`, `test:coverage`, and the aggregate `check` command.
- `.github/workflows/ci.yml`: runs the format gate before coverage in the `check` job.

### Trust model

- `src/editor/persist.ts`: owns `TRUST_SESSION_VERSION`, serialization, and fail-closed parsing.
- `src/editor/persist.test.ts`: proves legacy/unknown-version handling and current-version round trips.
- `src/editor/storeTypes.ts`: owns the shared `ProjectCommitPatch` type without adding a module cycle.
- `src/editor/store.ts`: owns persistence ordering and the public local-project trust contract.
- `src/editor/storeProject.ts`: makes local project and demo trust transitions atomic.
- `src/editor/store.test.ts`: proves the first persisted trust value for local project, demo, import, and undo/redo.
- `src/editor/assets.ts`: owns the local-upload `isSafeAsset()` gate and the new `unsafe-content` error.
- `src/editor/assets.test.ts`: proves the upload boundary for hostile and benign files.
- `src/editor/storeAssets.test.ts`: proves add/replace behavior at the store boundary without changing the public store API.
- `src/editor/i18n.test.ts`: proves the exact Arabic and English unsafe-content messages.
- `src/editor/locales/ar.ts`, `src/editor/locales/en.ts`: own the two `error.asset.unsafe-content` messages.
- `src/export/site.test.ts`: owns the deduplicated hostile namespace SVG fixture.
- `e2e/*.spec.ts` and `scripts/check-csp.mjs`: current-version trusted-session fixtures include `trustVersion: 1`; the legacy fail-closed path stays covered by `persist.test.ts`.

### Governance

- `AGENTS.md`, `README.md`, `docs/SETUP.md`: user-facing quality commands, measured baseline, trust/upload contract, and current sandbox policy.
- `.ai/rules/testing.md`, `.ai/rules/quality.md`, `.ai/rules/code-style.md`, `.ai/rules/deployment.md`, `.ai/rules/security.md`, `.ai/rules/project.md`, `.ai/rules/i18n.md`: measured baseline, format gate, CI order, trust-envelope facts, bounded upload language, production-dependency audit scope, and actual locale dictionary locations.
- `tasks/BACKLOG.md`, `tasks/README.md`, `tasks/D1-prettier-normalization.md`: Stage 4 status, measured commands, and removal of active `git add -A` guidance.
- `.github/instructions/tests.instructions.md`, `.cursor/rules/project-conventions.mdc`, `.claude/CLAUDE.md`, `.github/copilot-instructions.md`, `.junie/guidelines.md`: pointer baselines and commands without duplicating policy.
- `scripts/check.sh`: delegates to the single aggregate `npm run check` gate.
- `docs/DISCUSSIONS.md`: owner decision for Stage 4 scope and Commit+PR delivery.

### Inherited commit ownership

The approved matrix in Task 2 uses seven whole-path commits. Shared Canvas files are assigned atomically to the Canvas integration commit so every intermediate snapshot compiles; their owner, Wave A, and Phase 2 provenance remains recorded inside `attribution.md` rather than being guessed through unstable hunk splits.

| Commit                                                                      | Owner                                                                            | Exact path count |
| --------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ---------------: |
| `fix(editor): reserve loaded project identifiers`                           | Inherited ID reservation                                                         |                5 |
| `perf(canvas): share one render plan across editor and preview`             | Inherited owner dual-frame work + Wave A recovery + Phase 2 shared render plan   |               30 |
| `fix(a11y): make timeline tracks keyboard operable and prove Tab traversal` | Inherited M12, including the inseparable Stage 3 timeline formatting/title delta |                6 |
| `fix(security): reject scripted SVG in import and export`                   | Inherited W1, including the UTF-16 BOM follow-up                                 |                3 |
| `fix(security): persist imported projects as untrusted`                     | Inherited W2                                                                     |                2 |
| `docs: record Stage 3 security and accessibility evidence`                  | Inherited Stage 3 report, research, plan, and design                             |                4 |
| `docs: reconcile Stage 3 task metadata and governance`                      | Inherited Stage 3 governance and task metadata                                   |               24 |

## Evidence Protocol

Every task begins by loading the guard for a unique scope:

```powershell
$root = 'C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-sdd'
. "$root\guard.ps1" -EvidenceRoot "$root\evidence" -Scope 'task-05'
```

Run a native command through the guard and assert its decisive output:

```powershell
$result = Invoke-Native -Name 'focused-tests' -FilePath 'node' -Arguments @(
  '--experimental-strip-types',
  '--test',
  'src/editor/designSteps.test.ts'
) -ExpectedExitCode @(0) -ExpectStdOutRegex @('tests 3','pass 3','fail 0')
```

The guard writes `<index>-<name>.command.txt`, `.stdout.log`, `.stderr.log`, `.combined.log`, and `.command.json`. Do not use `Start-Transcript` or manually summarized output as a substitute.

For an expected-RED probe, name the exact nonzero exit and the decisive failure:

```powershell
$result = Invoke-Native -Name 'expected-red' -FilePath 'node' -Arguments @(
  '--experimental-strip-types',
  '--test',
  'src/editor/designSteps.test.ts'
) -ExpectedExitCode @(1) -ExpectCombinedRegex @('ERR_MODULE_NOT_FOUND','designSteps\.ts')
```

For a deliberate `git diff --no-index` difference, use exit `1` and assert the two blob hashes separately; do not accept another nonzero code.

### Node 22.12.0 acceptance runtime

Use the official portable Windows runtime under the approved Temp directory. The archive SHA-256 is `2B8F2256382F97AD51E29FF71F702961AF466C4616393F767455501E6AECE9B8`, as published in the official `v22.12.0/SHASUMS256.txt`.

```powershell
$nodeRoot = Join-Path $env:TEMP 'node-v22.12.0-win-x64'
$env:PATH = "$nodeRoot;$env:PATH"
$node = Join-Path $nodeRoot 'node.exe'
$result = Invoke-Native -Name 'node-version' -FilePath $node -Arguments @('--version') -ExpectStdOutRegex '^v22\.12\.0\r?$'
```

Every task that records unit, coverage, lint, build, CSP, audit, or E2E evidence uses this runtime. Before any `npm` or `npx` command, prepend `$nodeRoot` to `PATH` in that command block and assert `node --version` is `v22.12.0`; the helper performs the same isolation for snapshot gates. Do not reuse Node 24 percentages or allow ambient `npm`/`npx` resolution to select another runtime.

### Coverage event gate

Node 22.12 requires one `--test-reporter-destination` for every `--test-reporter`. The proven command shape is:

```text
node --experimental-strip-types --experimental-test-coverage
  --test-reporter=spec --test-reporter-destination=stdout
  --test-reporter=<reporter-uri> --test-reporter-destination=stdout
  --test src/editor/*.test.ts src/export/*.test.ts src/components/*.test.ts
```

The reporter rounds raw event percentages to two decimals, compares them with `97.24 / 85.13 / 94.73`, requires at least `550` passed tests, and rejects failed/cancelled/skipped/todo tests.

### Machine-asserted acceptance matrix

| Criterion                                              | Owning task                             | Automated proof                                                                                                                            |
| ------------------------------------------------------ | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| 1. No inherited change is lost                         | Tasks 2–4                               | Exact path-set plus per-path raw SHA-256/Git-blob assertions before/after every inherited commit; seven commit counts `5+30+6+3+2+4+24=74` |
| 2. Zero lint diagnostics                               | Task 6                                  | `npm run lint` is `oxlint --deny-warnings`; RED probe proves a warning exits nonzero; final lint exits 0                                   |
| 3. Global format gate                                  | Tasks 7–8                               | Exact three-file RED list, then global `prettier --check .` and explicit `.cursor/rules/*.mdc` check both exit 0                           |
| 4. `check` and CI include format                       | Task 8                                  | Script text and ordered CI-line assertions                                                                                                 |
| 5. Legacy/unknown trust fails closed                   | Task 9                                  | Named focused tests fail RED and pass GREEN; project/page retained                                                                         |
| 6. Local first write is atomic; import stays untrusted | Task 10                                 | Named focused tests inspect runtime and first stored JSON; undo/redo stays untrusted                                                       |
| 7. Hostile local SVG is rejected                       | Task 11                                 | UTF-8/UTF-16LE BOM upload tests plus add/replace preservation tests                                                                        |
| 8. W1 remains bounded                                  | Tasks 11, 13, 14, 16                    | Governance/report wording and independent Spec review                                                                                      |
| 9. Quality matrix is green and non-regressive          | Tasks 8, 13–16                          | Coverage event reporter, E2E JSON stats, type/build/CSP/audit commands                                                                     |
| 10. Protected bytes are unchanged                      | Tasks 4, 14, 16                         | Four file hashes and three emitted-script hashes                                                                                           |
| 11. PR and remote jobs are green                       | Tasks 15–16                             | Exact PR head SHA; newest API run whose `pull_requests[].number` matches; `check`/`image`/`policy` all `success`                           |
| 12. RC and final-head clean checkouts pass             | Tasks 15–16                             | Exact checkout SHA, full gate, empty `git status --porcelain`                                                                              |
| 13. Stage 4 report is independent and traceable        | **PENDING REPORT REVIEW until Task 16** | Two report reviewers; exact RED/GREEN, PR URL, RC evidence, rollback, and VERIFIED/NOT VERIFIED separation                                 |
| 14. Standards and Spec reviews pass                    | Tasks 14 and 16                         | No open Critical/Important finding                                                                                                         |
| 15. Forbidden history/dependency operations are absent | Tasks 1–16                              | Explicit-path commits, unchanged lockfile, retained local artifacts, no merge                                                              |

### Fresh inherited-snapshot matrix

The original `profiles.json` was discarded because its C1/C2 logs contained test files absent from the labeled snapshot and the later snapshot lacked complete `node_modules`. The replacement file was regenerated from the fresh measurements below and is stored at `C:\Users\Administrator\AppData\Local\Temp\qatma-stage4-profiles-50463c189de84303bf8460c4fb34d843\profiles.json` with SHA-256 `B33A72F274E271408920CE09695B019F3FD5E7EA8D561F4DAD1F7A9F1E1C4971`. Each snapshot received a guarded `npm ci` before three repeated coverage runs under Node `22.12.0`; the branch column reports the observed range. The coverage-shape probe proved that C1 alternated between `3525/4035` and `3525/4034` covered/total branches while the covered count stayed fixed: `persist.ts:39` appeared as one extra uncovered branch entry in some runs. Unit evidence is under `evidence\fresh-profile-ranges`; shape evidence is under `evidence\coverage-shape-compare`; the earlier diagnostic runs remain under `evidence\fresh-unit-profiles*`; E2E inventory evidence is under `evidence\e2e-list-diagnostic`.

| Snapshot | Unit tests | Coverage lines / branches / functions | E2E specs | Ordinary Prettier exceptions | MDC Prettier exceptions | Lint warnings |
| -------- | ---------: | ------------------------------------: | --------: | ---------------------------: | ----------------------: | ------------: |
| C1       |        535 |         `98.29 / 87.36–87.38 / 95.27` |       113 |                            1 |                       1 |             6 |
| C2       |        542 |         `98.30 / 87.49–87.52 / 95.31` |       117 |                            3 |                       1 |             6 |
| C3       |        545 |               `98.31 / 87.68 / 95.33` |       121 |                            3 |                       1 |             6 |
| C4       |        549 |         `98.32 / 87.79–87.81 / 95.35` |       121 |                            3 |                       1 |             6 |
| C5       |        550 |         `98.32 / 87.81–87.83 / 95.36` |       121 |                            3 |                       1 |             6 |
| C6       |        550 |         `98.32 / 87.81–87.83 / 95.36` |       121 |                            3 |                       1 |             6 |
| C7       |        550 |         `98.32 / 87.81–87.83 / 95.36` |       121 |                            3 |                       0 |             6 |

The ordinary exception sets are C1 `src/editor/projectJson.test.ts` and C2–C7 `e2e/canvasMeasurement.spec.ts`, `e2e/typing.spec.ts`, `src/editor/projectJson.test.ts`. The single MDC exception is `.cursor/rules/project-conventions.mdc` through C6; the governance commit C7 formats it, so C7 and every final gate require zero MDC exceptions. The intermediate profile uses the C1 minima, not the final acceptance profile. Every snapshot gate records actual counts, coverage, ordinary exceptions, and MDC exceptions rather than substituting the floor.

---

### Task 0: Close the helper-contract and plan-review findings

**Files:**

- Modify externally: `C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-sdd\guard.ps1`
- Modify externally: `C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-sdd\guard.tests.ps1`
- Modify: `docs/superpowers/specs/2026-12-14-stage-4-release-readiness-design.md`
- Modify: `docs/superpowers/plans/2026-12-14-stage-4-release-readiness.md`

**Interfaces:**

- Consumes: the failed Standards/Spec reviews, the seven isolated inherited snapshots, and the measured Node `22.12.0` profiles.
- Produces: a tested evidence helper, an explicit intermediate/final snapshot profile, and a plan/spec whose paths, hashes, commands, and review gates are internally consistent.

- [x] **Step 1: Observe the helper RED**

  Run `guard.tests.ps1` before adding the missing contracts. The first observed RED was `ConvertFrom-Stage4CoverageGate is not recognized`; later focused REDs proved the missing `-Sha` selector input, the missing snapshot assertion, and the missing profile helpers.

- [x] **Step 2: Implement only the tested helper contracts**

  `guard.ps1` now provides environment overrides, coverage/lint parsers, a safe local-file URI converter, exact-SHA PR-run selection, PR open/unmerged and binding assertions, fresh index export, per-path Git-blob comparison, intermediate/final profiles, explicit intermediate E2E floors, an exact ordinary/MDC Prettier exception contract, an iterative Playwright spec counter, and an isolated portable Node 22.12 PATH for every npm/npx command in the snapshot gate. `guard.tests.ps1` must end with `STAGE4_GUARD_TESTS_PASS assertions=42`.

- [x] **Step 3: Measure the inherited E2E inventory without recursive PowerShell traversal**

  Under Node `22.12.0`, run Playwright `--list --reporter=json` for C1–C7 through `Invoke-Native`. The observed spec counts are `113,117,121,121,121,121,121`; `--list` reports these under `stats.skipped`, not `stats.expected`.

- [x] **Step 4: Apply every open review finding to the design and plan**

  Resolve the seven-commit matrix, per-path hash proof, detached approval sidecar, approval-before-planning-commit sequencing, C1–C7 profile values, B1/B2 test setup, `.ai/rules/i18n.md`, test naming, audit scope, exact-SHA run selection, and governance re-sync requirements in both documents.

- [x] **Step 5: Re-run deterministic document checks**

  Run Prettier on both Markdown files, `prettier --check` on them, and the explicit `.cursor/rules/*.mdc` Markdown check. Because the two planning paths are still untracked, create a zero-byte file outside the repository and run `git diff --no-index --check -- <empty-file> <planning-path>` for each path; require the expected content-difference exit `1` with empty stdout/stderr. A whitespace defect exits `3` and emits a `trailing whitespace`/whitespace-error diagnostic, so this is a real check rather than the vacuous tracked-tree `git diff --check`. Task 2 Step 6 repeats `git diff --cached --check -- <design> <plan>` after approval and staging, immediately before the planning commit. Store all raw logs through the guard.

- [x] **Step 6: Re-run independent Standards and Spec reviews**

  Review the corrected design and plan against the repository rules. Both reviewers must end `PASS` with no open Critical/Important finding before Task 1 starts.

---

### Task 1: Freeze the inherited state and prepare the approved planning artifacts

**Files:**

- Create externally: `C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-sdd\baseline\`
- Create externally: `C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-sdd\baseline\unstaged.patch`
- Create externally: `C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-sdd\baseline\index.patch`
- Create externally: `C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-sdd\baseline\status.txt`
- Create externally: `C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-sdd\baseline\tracked.txt`
- Create externally: `C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-sdd\baseline\untracked.txt`
- Create externally: `C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-sdd\baseline\untracked\**`
- Create externally: `C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-sdd\baseline\untracked-hashes.txt`
- Create externally: `C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-sdd\baseline\projectIds-index.blob`
- Create externally: `C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-sdd\baseline\projectIds-worktree.blob`
- Create externally: `C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-sdd\baseline\index-tree\src\editor\projectIds.ts`
- Create externally: `C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-sdd\baseline\protected-hashes.txt`
- Create or update externally: `C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-sdd\progress.md`
- Prepare, then commit only after Task 2 approval: `docs/superpowers/specs/2026-12-14-stage-4-release-readiness-design.md`
- Prepare, then commit only after Task 2 approval: `docs/superpowers/plans/2026-12-14-stage-4-release-readiness.md`

**Interfaces:**

- Consumes: the approved Stage 4 design, this plan, the five materialized external helper/test files, and the inherited dirty index/worktree.
- Produces: recoverable binary snapshots, two standalone `projectIds.ts` blobs, a verified external ledger, and review-ready planning artifacts. The docs-only planning commit waits for the explicit owner approval in Task 2, as required by the approved design.

- [x] **Step 1: Verify the external evidence helpers and Node runtime**

  Verify the five helper/test hashes listed in File Map and the official Node archive/runtime hash. Run the guard’s `node-version` probe and record `v22.12.0`. Do not continue if a helper hash differs; update this plan and ledger first.

- [x] **Step 2: Capture the complete Git state**

  Assert the external `baseline\` directory does not exist, create it once, and then capture through `Invoke-Native`:

  ```text
  git status --short --untracked-files=all
  git diff --name-only HEAD --
  git ls-files --others --exclude-standard
  ```

  Store stdout in `baseline\status.txt`, `baseline\tracked.txt`, and `baseline\untracked.txt`. Machine-assert `total=78`, `M=58`, `AM=1`, `??=19` before the planning commit and record that the accepted inherited subset was `total=76`, `M=58`, `AM=1`, `??=17`.

- [x] **Step 3: Capture binary patches and byte copies**

  Assert the external `baseline\` directory is the directory created in Step 2, and assert that neither patch output already exists. Run through the guard:

  ```text
  git diff --binary --output=<baseline>\unstaged.patch --
  git diff --cached --binary --output=<baseline>\index.patch --
  ```

  Assert both patch files exist and are non-empty. Copy every untracked path into `baseline\untracked\`, preserving relative paths. For each source/copy pair, assert identical SHA-256 values and write the complete sorted inventory to `baseline\untracked-hashes.txt`. Assert `probe-timeline.mjs` and `timeline-shot.png` are present in both locations.

- [x] **Step 4: Materialize both `projectIds.ts` blobs as standalone files**

  Create `<baseline>\index-tree\src\editor\` before invoking Git; `checkout-index --prefix` does not create the destination's parent directories and otherwise exits `128`. Export the index version with `git checkout-index --prefix=<baseline>\index-tree\ -- src/editor/projectIds.ts`, copy that export to `projectIds-index.blob`, and copy the worktree file to `projectIds-worktree.blob`. Assert:

  ```text
  git hash-object --no-filters <baseline>\index-tree\src\editor\projectIds.ts = 352abfb4f558cb629013a46a3a6c563b7d9f08f0
  git hash-object --no-filters <baseline>\projectIds-index.blob = 352abfb4f558cb629013a46a3a6c563b7d9f08f0
  git hash-object --no-filters <baseline>\projectIds-worktree.blob = a50a2808e0e85a8fbb1033ad52eba0d033225975
  ```

  Run `git diff --no-index` between the standalone files with expected exit `1`, and assert both hashes again. The patches remain as a second recovery path.

- [x] **Step 5: Capture protected provenance**

  Record SHA-256 for:

  ```text
  src/editor/render.ts = 3C458075304650933FE3D8542869411F3967DDFBD3411A73805EAB2BC8877C54
  src/components/useCanvasMessages.ts = 90AE5B85EA40308C6D09E4C420820BB84C036BD380CA160D0AC01E1DEB3C41EA
  src/components/canvasFrameRole.ts = 20C45FA552D05528D283585A58823605B81AE0DF425E2B8A19198DE752C0EAE2
  src/editor/canvasScripts.ts = 837C8024352D941323DD51C8A1ABBDB0510F538C2BD0FFBC2A995910A1E148E6
  ```

  Import `EDITOR_SCRIPT`, `PREVIEW_SCRIPT`, and `CAROUSEL_SCRIPT_BODY` under Node 22.12 and assert:

  ```text
  EDITOR_SCRIPT = 36023bb6ff36cf2b0f1059c2940e831894f65a659cab723ac7e0e3138171c940
  PREVIEW_SCRIPT = 23567c874fe0d91ac5f11e6a7562ec3209058662dcdcf43f35b262b4bb9c04e4
  CAROUSEL_SCRIPT_BODY = 5a44fd0b3012cbe87a2dad0c1c8f208629ea61214cd0f957dbff903a64d67182
  ```

  These are provenance only; Task 4 captures the binding post-inherited baseline.

- [x] **Step 6: Start the external Stage 4 ledger**

  Create or update `progress.md` with the deep-writing sections: state header; ledger of completed work; deviations/residual risks; verification trail; reuse pointers; not verified. Include the repository path, branch, starting HEAD, inventories, helper hashes, plan/design links, binding owner decisions, one row per task, and the two retained local artifacts. Do not put temporary evidence under `.superpowers/sdd/**`.

- [x] **Step 7: Format and verify the planning artifacts without committing them**

  Format/check the design and plan through the guard. Keep both files untracked and do not stage them yet. The approved design requires explicit owner approval before the design and plan enter Git history.

- [x] **Step 8: Record Task 1 evidence**

  Record the snapshot paths, inventory counts, helper/runtime hashes, both standalone blob hashes, all seven provenance hashes, and the pending planning-commit state in the external ledger. Do not record a planning commit SHA until Task 2 Step 6.

---

### Task 2: Build and approve the dirty-tree attribution matrix

**Files:**

- Create externally: `C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-sdd\baseline\attribution.json`
- Create externally: `C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-sdd\baseline\attribution.md`
- Create externally: `C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-sdd\baseline\attribution-approval.json`
- Create externally: `C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-sdd\baseline\owner-dual-frame.patch`
- Create externally: `C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-sdd\baseline\owner-wip2.patch`
- Commit only after approval: `docs/superpowers/specs/2026-12-14-stage-4-release-readiness-design.md`, `docs/superpowers/plans/2026-12-14-stage-4-release-readiness.md`
- Read only: every path in `baseline\status.txt` and `baseline\untracked.txt`

**Interfaces:**

- Consumes: the binary index/worktree patches, the approved inherited source inventory from Task 1, and recovered owner objects `c68305787263f3e10ae9d58f5c514269db263a0b` and `06268b6e7b5a2033ea8d96a5190d81b677a47730`.
- Produces: one approved commit owner plus raw SHA-256 and Git-blob evidence for every inherited path, a detached approval record, and the docs-only planning commit required by the approved design.

- [x] **Step 1: Enumerate the complete tracked and untracked inventory**

  Re-run the Task 1 inventory commands through the guard. Build the inherited commit-bound set as the union of `git diff --name-only HEAD` and untracked paths. At this point the design and plan remain untracked, so exclude these four paths from that union: the two planning files plus `probe-timeline.mjs` and `timeline-shot.png`. Assert exactly `74` inherited paths and no others.

- [x] **Step 2: Write the canonical machine-readable attribution matrix**

  Assert `attribution.json` and `attribution.md` do not already exist in the external baseline directory. Create `attribution.json` with this shape:

  ```json
  {
    "schemaVersion": 2,
    "commits": [
      {
        "subject": "fix(editor): reserve loaded project identifiers",
        "paths": [],
        "pathEvidence": {
          "<path>": { "sha256": "<raw-byte-sha256>", "gitBlob": "<clean-filtered-blob>" }
        }
      }
    ],
    "localArtifacts": ["probe-timeline.mjs", "timeline-shot.png"]
  }
  ```

  Populate the seven commit subjects and path arrays from Tasks 3–4. For every inherited path, compute the raw-byte SHA-256 with `Get-FileHash -Algorithm SHA256` and the clean-filtered Git blob with `git hash-object --path=<path> -- <file>`, both through guarded evidence where the command is native. Record both values; `src/editor/projectIds.ts` uses the final working-tree blob `a50a2808e0e85a8fbb1033ad52eba0d033225975`. Generate `attribution.md` as the human-readable table with one row per path, commit subject, provenance labels, both hashes where relevant, and the two explicit `KEEP_LOCAL_UNTRACKED` rows.

- [x] **Step 3: Machine-prove no gaps, duplicates, or extra owners**

  Parse `attribution.json`. Assert the union of all commit paths equals the 74-path inherited set exactly; every path occurs once; commit counts are exactly `5,30,6,3,2,4,24`; local artifacts are exactly the two excluded paths; and `pathEvidence` contains exactly one raw SHA-256 plus expected Git blob for every owned path. Do not accept `unknown`, `ignore`, a second owner, or a path without byte evidence.

- [x] **Step 4: Preserve the recovered owner objects as external patches**

  Through the guard, capture the owner patch against this exact 17-path set recovered from `c683057^..c683057`:

  ```text
  e2e/adobe.spec.ts
  e2e/blocks.spec.ts
  e2e/canvasFrame.spec.ts
  e2e/canvasMeasurement.spec.ts
  e2e/carousel.spec.ts
  e2e/design.spec.ts
  e2e/guides.spec.ts
  e2e/selectionToolbar.spec.ts
  e2e/smoke.spec.ts
  e2e/styleInspector.spec.ts
  e2e/typing.spec.ts
  e2e/workflows.spec.ts
  scripts/check-csp.mjs
  src/App.tsx
  src/components/Canvas.tsx
  src/components/CanvasArea.tsx
  src/components/useCanvasModel.ts
  ```

  Assert `owner-dual-frame.patch` and `owner-wip2.patch` do not already exist. Then capture both patches with this PowerShell array so the path set cannot drift from the list above:

  ```powershell
  $baseline = "$env:TEMP\opencode\qatma-stage4-sdd\baseline"
  $ownerPaths = @(
    'e2e/adobe.spec.ts',
    'e2e/blocks.spec.ts',
    'e2e/canvasFrame.spec.ts',
    'e2e/canvasMeasurement.spec.ts',
    'e2e/carousel.spec.ts',
    'e2e/design.spec.ts',
    'e2e/guides.spec.ts',
    'e2e/selectionToolbar.spec.ts',
    'e2e/smoke.spec.ts',
    'e2e/styleInspector.spec.ts',
    'e2e/typing.spec.ts',
    'e2e/workflows.spec.ts',
    'scripts/check-csp.mjs',
    'src/App.tsx',
    'src/components/Canvas.tsx',
    'src/components/CanvasArea.tsx',
    'src/components/useCanvasModel.ts'
  )
  $ownerArgs = @(
    'diff',
    '--binary',
    "--output=$baseline\owner-dual-frame.patch",
    'HEAD',
    'c68305787263f3e10ae9d58f5c514269db263a0b',
    '--'
  ) + $ownerPaths
  Invoke-Native -Name 'capture-owner-dual-frame-patch' -FilePath 'git' -Arguments $ownerArgs
  $wip2Args = @(
    'diff',
    '--binary',
    "--output=$baseline\owner-wip2.patch",
    'c68305787263f3e10ae9d58f5c514269db263a0b',
    '06268b6e7b5a2033ea8d96a5190d81b677a47730',
    '--',
    'e2e/canvasMeasurement.spec.ts',
    'e2e/guides.spec.ts',
    'scripts/check-csp.mjs'
  )
  Invoke-Native -Name 'capture-owner-wip2-patch' -FilePath 'git' -Arguments $wip2Args
  ```

  Assert both patches exist and are non-empty. They are forensic evidence only; the abandoned WIP2 plain-`iframe` CSP reversal is not applied.

- [x] **Step 5: Obtain explicit owner approval**

  Present `attribution.md` and obtain explicit approval for all four policy points:

  1. recovered owner attribution from `c683057`/`06268b6`, including later current-worktree click/scroll hardening;
  2. one atomic Canvas commit for owner + Wave A + Phase 2 shared paths;
  3. final-worktree-only `projectIds.ts` in Git history, with both blobs external;
  4. the unrecoverable Stage 3 timeline formatting/title delta folded into M12.

  After explicit owner approval, assert `attribution-approval.json` does not already exist, then create the detached `attribution-approval.json` sidecar with `approvedBy`, `approvedAt`, the four approved policy points, `attributionJsonSha256`, and `attributionMdSha256`:

  ```json
  {
    "schemaVersion": 1,
    "approvedBy": "<owner>",
    "approvedAt": "<utc-iso-8601>",
    "approvedPolicyPoints": [1, 2, 3, 4],
    "attributionJsonSha256": "<sha256>",
    "attributionMdSha256": "<sha256>"
  }
  ```

  Do not place either file hash inside `attribution.json` or `attribution.md`; that would create a self-hash contradiction. Copy the sidecar and its two referenced hashes to the external ledger. If either attribution file changes, invalidate the sidecar, rerun Steps 1–4, and obtain re-approval. The planning commit and every inherited commit remain blocked until this step passes.

- [ ] **Step 6: Commit the approved planning artifacts without touching inherited work**

  Re-run the Task 1 Step 7 formatting and whitespace checks through the guard. Stage exactly the two paths with `git add -- <design> <plan>` through the guard. Run `git diff --cached --check -- <design> <plan>` through the guard and require exit `0`. The real index already contains the inherited `src/editor/projectIds.ts`; use `git commit --only` so the planning commit contains only the two planning files:

  ```text
  git commit --only -m "docs: design Stage 4 release readiness" -- <design> <plan>
  ```

  Assert the commit’s exact path set is the two planning files. Assert `git diff --cached --name-only` still lists only `src/editor/projectIds.ts`. Record the planning commit SHA in the external ledger.

- [ ] **Step 7: Preserve the inherited index boundary before the first inherited commit**

  Through the guard, run `git restore --staged -- src/editor/projectIds.ts`. Assert the working-tree blob is still `a50a280...`, the cached diff is empty, and both standalone external blobs still hash to their expected values.

- [ ] **Step 8: Record the approval and planning-commit evidence**

  Record the planning commit SHA, approval-sidecar path and SHA-256, both attribution-file hashes referenced by the sidecar, the exact 74-path set, and the empty cached-diff assertion in the external ledger. Do not create or infer an approval record without the owner’s explicit response.

---

### Task 3: Commit the inherited ID and Canvas integration work

**Files:**

- Commit 1: `src/editor/createNode.ts`, `src/editor/projectJson.ts`, `src/editor/projectJson.test.ts`, `src/editor/projectIds.ts`, `src/editor/projectIds.test.ts`
- Commit 2: the 30-path Canvas/Phase 2 array in Step 3
- Read only: `C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-sdd\baseline\attribution.json`

**Interfaces:**

- Consumes: the approved attribution matrix and final `projectIds.ts` bytes from Task 2.
- Produces: two reviewed inherited commits whose exported index snapshots compile and pass their gates.

- [ ] **Step 1: Prove the inherited-commit preflight**

  Assert the branch, Task 2 planning commit, empty cached diff, exact 74-path inherited set, and unchanged local artifacts through the guard.

- [ ] **Step 2: Stage and verify the atomic ID-reservation commit**

  Stage exactly:

  ```text
  src/editor/createNode.ts
  src/editor/projectJson.test.ts
  src/editor/projectJson.ts
  src/editor/projectIds.test.ts
  src/editor/projectIds.ts
  ```

  Use `Assert-ExactPathSet` against the cached path list. Run `git diff --cached --check`, inspect the stat, and assert the staged `projectIds.ts` blob is `a50a2808e0e85a8fbb1033ad52eba0d033225975`. For each of the five paths, assert `git ls-files --stage` exposes the exact `gitBlob` recorded in `attribution.json` and the working-tree bytes still expose the recorded SHA-256.

- [ ] **Step 3: Verify and commit the ID-reservation snapshot**

  Create the external parent `C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-sdd\snapshots\` once if it does not exist. Generate a fresh GUID-suffixed path under it, assert the destination does not exist, and export the staged index through `Export-Stage4IndexSnapshot`. That helper must reject an existing destination, compare the exact path set, and compare every exported file’s clean-filtered Git blob with the index.

  Run `Invoke-Stage4SnapshotGate -Profile intermediate -MinimumE2ETests 113` against that fresh export with the inherited warning map:

  ```text
  src/components/DesignPanelSections.tsx:react(only-export-components) = 1
  src/editor/blockInteractions.ts:eslint(no-useless-escape) = 5
  ```

  and the exact C1 ordinary Prettier exception set:

  ```text
  src/editor/projectJson.test.ts
  ```

  Pass the exact C1 MDC exception separately with `-ExpectedMdcFormatExceptions @('.cursor/rules/project-conventions.mdc')`. Require the gate to return actual unit count `535`, actual coverage `98.29% lines / 87.36–87.38% branches / 95.27% functions`, and actual E2E count `113`. Add focused gates for `src/editor/projectIds.test.ts` and `src/editor/projectJson.test.ts`. Commit with `fix(editor): reserve loaded project identifiers`; assert the commit’s exact path set and an empty cached diff.

- [ ] **Step 4: Stage and verify the atomic Canvas integration commit**

  Stage exactly:

  ```text
  docs/superpowers/plans/2026-12-12-phase-2-performance-ux.md
  docs/superpowers/plans/2026-12-12-wave-a-preview-recovery.md
  docs/superpowers/specs/2026-12-12-phase-2-performance-ux-design.md
  docs/superpowers/specs/2026-12-12-wave-a-preview-recovery-design.md
  e2e/adobe.spec.ts
  e2e/blocks.spec.ts
  e2e/canvasFrame.spec.ts
  e2e/canvasMeasurement.spec.ts
  e2e/carousel.spec.ts
  e2e/design.spec.ts
  e2e/guides.spec.ts
  e2e/selectionToolbar.spec.ts
  e2e/smoke.spec.ts
  e2e/styleInspector.spec.ts
  e2e/typing.spec.ts
  e2e/workflows.spec.ts
  scripts/benchmark-canvas-documents.mjs
  scripts/check-csp.mjs
  src/App.tsx
  src/components/Canvas.tsx
  src/components/CanvasArea.tsx
  src/components/canvasFrameRole.ts
  src/components/useCanvasDocument.ts
  src/components/useCanvasMeasurement.ts
  src/components/useCanvasMessages.test.ts
  src/components/useCanvasMessages.ts
  src/components/useCanvasModel.ts
  src/editor/canvasScripts.ts
  src/editor/render.ts
  src/editor/renderPageVariants.test.ts
  ```

  Assert the exact 30-path set, cached whitespace, and stat. For every staged path, assert its index blob equals the approved `attribution.json` `gitBlob` and its working-tree SHA-256 equals the approved raw hash.

- [ ] **Step 5: Verify and commit the Canvas integration snapshot**

  Generate another fresh GUID-suffixed snapshot path, export the staged index through `Export-Stage4IndexSnapshot`, and run `Invoke-Stage4SnapshotGate -Profile intermediate -MinimumE2ETests 117` with the same six-warning map and the exact C2 ordinary Prettier exception set:

  ```text
  e2e/canvasMeasurement.spec.ts
  e2e/typing.spec.ts
  src/editor/projectJson.test.ts
  ```

  Pass the exact C2 MDC exception separately with `-ExpectedMdcFormatExceptions @('.cursor/rules/project-conventions.mdc')`. Require actual unit count `542`, actual coverage `98.30% lines / 87.49–87.52% branches / 95.31% functions`, and actual E2E count `117`. Add focused gates for `src/editor/renderPageVariants.test.ts`, `src/editor/projectIds.test.ts`, `e2e/canvasFrame.spec.ts`, `e2e/canvasMeasurement.spec.ts`, `e2e/workflows.spec.ts`, and `scripts/benchmark-canvas-documents.mjs`. Commit with `perf(canvas): share one render plan across editor and preview`; assert the exact 30-path set and an empty cached diff.

- [ ] **Step 6: Record the two inherited commits**

  Record both SHAs, exported snapshot paths, exact gate results, protected-hash comparison, and `git revert <sha>` rollback commands in the external ledger.

---

### Task 4: Commit the inherited accessibility, security, and Stage 3 evidence work

**Files:**

- Commit 3: `src/components/TimelineTracks.tsx`, `src/editor/timeline.ts`, `src/editor/timeline.test.ts`, `src/editor/locales/ar.ts`, `src/editor/locales/en.ts`, `e2e/timeline.spec.ts`
- Commit 4: `src/editor/assets.ts`, `src/editor/assets.test.ts`, `src/export/site.test.ts`
- Commit 5: `src/editor/storeIo.ts`, `src/editor/store.test.ts`
- Commit 6: `docs/PROJECT_REVIEW-2026-12-12.md`, `docs/research/2026-12-12-svg-execution-context.md`, `docs/superpowers/plans/2026-12-12-stage-3-trust-safety-a11y-closure.md`, `docs/superpowers/specs/2026-12-12-stage-3-trust-safety-a11y-closure-design.md`
- Commit 7: the 24 governance paths in Step 5

**Interfaces:**

- Consumes: the approved attribution matrix and the clean tracked boundary after Task 3.
- Produces: five reviewed inherited commits, a tracked tree containing no inherited implementation change, and the binding Stage 4 protected-hash/complexity baseline.

- [ ] **Step 1: Commit the M12 accessibility work**

  Stage exactly the six Commit 3 paths, assert the exact set and approved per-path hashes, export to a fresh GUID-suffixed snapshot, and run `Invoke-Stage4SnapshotGate -Profile intermediate -MinimumE2ETests 121` with the six-warning map, the three-file ordinary Prettier exception set, and the exact MDC exception `.cursor/rules/project-conventions.mdc`. Require actual unit count `545`, coverage `98.31% lines / 87.68% branches / 95.33% functions`, and E2E `121`. Add focused `src/editor/timeline.test.ts` and `e2e/timeline.spec.ts` gates; the specified timeline journey must remain `4/4`. Commit with `fix(a11y): make timeline tracks keyboard operable and prove Tab traversal`; assert the exact path set and empty cached diff.

- [ ] **Step 2: Commit the W1 SVG detector work**

  Stage exactly `src/editor/assets.ts`, `src/editor/assets.test.ts`, and `src/export/site.test.ts`; assert the exact set and approved per-path hashes; export to a fresh GUID-suffixed snapshot and run `Invoke-Stage4SnapshotGate -Profile intermediate -MinimumE2ETests 121` with the six-warning map, the three-file ordinary Prettier exception set, and the exact MDC exception `.cursor/rules/project-conventions.mdc`. Require actual unit count `549`, coverage `98.32% lines / 87.79–87.81% branches / 95.35% functions`, and E2E `121`. Add focused `src/editor/assets.test.ts` and `src/export/site.test.ts` gates. Commit with `fix(security): reject scripted SVG in import and export`; assert the exact path set and empty cached diff.

- [ ] **Step 3: Commit the W2 import-trust work**

  Stage exactly `src/editor/storeIo.ts` and `src/editor/store.test.ts`; assert the exact set and approved per-path hashes; export to a fresh GUID-suffixed snapshot and run `Invoke-Stage4SnapshotGate -Profile intermediate -MinimumE2ETests 121` with the six-warning map, the three-file ordinary Prettier exception set, and the exact MDC exception `.cursor/rules/project-conventions.mdc`. Require actual unit count `550`, coverage `98.32% lines / 87.81–87.83% branches / 95.36% functions`, and E2E `121`. Add the focused `src/editor/store.test.ts` gate. Commit with `fix(security): persist imported projects as untrusted`; assert the exact path set and empty cached diff.

- [ ] **Step 4: Commit the Stage 3 evidence documents**

  Stage exactly the four Commit 6 paths, assert the exact set and approved per-path hashes, export to a fresh GUID-suffixed snapshot and run `Invoke-Stage4SnapshotGate -Profile intermediate -MinimumE2ETests 121` with the six-warning map, the three-file ordinary Prettier exception set, and the exact MDC exception `.cursor/rules/project-conventions.mdc`. Require actual unit count `550`, coverage `98.32% lines / 87.81–87.83% branches / 95.36% functions`, and E2E `121`. Preserve the report’s historical values and explicit residual boundaries; do not rewrite them to Stage 4 values. Commit with `docs: record Stage 3 security and accessibility evidence`; assert the exact path set and empty cached diff.

- [ ] **Step 5: Commit the Stage 3 governance and task metadata**

  Stage exactly:

  ```text
  .ai/rules/code-style.md
  .ai/rules/quality.md
  .ai/rules/security.md
  .ai/rules/testing.md
  .cursor/rules/project-conventions.mdc
  .github/instructions/tests.instructions.md
  AGENTS.md
  docs/SETUP.md
  tasks/A1-secure-untrusted-rendering.md
  tasks/A2-autosave-quota-safety.md
  tasks/A3-upgrade-vite-audit.md
  tasks/B1-strict-test-types.md
  tasks/B2-node-coverage-gate.md
  tasks/B3-share-payload-limit.md
  tasks/B4-security-headers-csp.md
  tasks/BACKLOG.md
  tasks/C1-e2e-smoke-tests.md
  tasks/C2-lazy-site-viewer.md
  tasks/C3-exported-page-lang.md
  tasks/C4-refresh-project-docs.md
  tasks/D1-prettier-normalization.md
  tasks/D2-schema-version-release.md
  tasks/D3-error-boundary.md
  tasks/README.md
  ```

  Assert the exact 24-path set and approved per-path hashes; export to a fresh GUID-suffixed snapshot and run `Invoke-Stage4SnapshotGate -Profile intermediate -MinimumE2ETests 121` with the six-warning map, the three-file ordinary Prettier exception set, and **zero** MDC exceptions because this governance commit formats `.cursor/rules/project-conventions.mdc`. Require actual unit count `550`, coverage `98.32% lines / 87.81–87.83% branches / 95.36% functions`, and E2E `121`. Commit with `docs: reconcile Stage 3 task metadata and governance`. Do not correct the inherited `85.11%` label or three ordinary Prettier exceptions in this historical commit.

- [ ] **Step 6: Prove that no inherited tracked change remains**

  Assert the cached diff is empty and the only worktree output is:

  ```text
  ?? probe-timeline.mjs
  ?? timeline-shot.png
  ```

  Stop and reconcile any other path against the approved matrix.

- [ ] **Step 7: Capture the binding Stage 4 baseline**

  Reassert all four protected file hashes and all three emitted-script hashes from Task 1. Record the Task 4 HEAD SHA as the Stage 4 complexity baseline. Run `complexity.mjs --base <task4-sha>`; the baseline itself may contain historical metrics, but every later Stage 4 comparison must not worsen them.

- [ ] **Step 8: Record the inherited commit ledger**

  Record all seven inherited commit SHAs, exact path lists, approved per-path raw SHA-256/Git-blob comparisons, detached approval-sidecar hashes, fresh exported-snapshot paths and actual gate results, reviewer findings, protected hashes, complexity baseline, and rollback commands.

---

### Task 5: Move `stepOptions()` into a pure editor module

**Files:**

- Create: `src/editor/designSteps.ts`
- Create: `src/editor/designSteps.test.ts`
- Modify: `src/components/DesignPanelSections.tsx:1-4,203-211,255`

**Interfaces:**

- Consumes: the current `stepOptions(steps: Record<string, string>, cap = 50): string[]` behavior from the component module.
- Produces: the same named function from `src/editor/designSteps.ts`; the React module exports components only.

- [ ] **Step 1: Write the characterization tests**

  Create `src/editor/designSteps.test.ts` with `node:assert/strict` and `node:test`:

  ```ts
  it('should sort numeric steps numerically when all keys are numeric', () => {
    assert.deepEqual(stepOptions({ '10': 'wide', '2': 'mid', '1': 'small' }), ['1', '2', '10'])
  })

  it('should preserve insertion order for named steps when any key is non-numeric', () => {
    assert.deepEqual(stepOptions({ lg: 'large', sm: 'small', md: 'medium' }), ['lg', 'sm', 'md'])
  })

  it('should keep the first ordered steps when the cap is reached', () => {
    assert.deepEqual(stepOptions({ '3': 'c', '1': 'a', '2': 'b' }, 2), ['1', '2'])
  })
  ```

- [ ] **Step 2: Observe the decisive RED**

  Run the focused command through the guard with expected exit `1` and combined patterns `ERR_MODULE_NOT_FOUND` and `designSteps\.ts`. Do not accept a generic nonzero exit.

- [ ] **Step 3: Create the pure module and move the implementation unchanged**

  Export `stepOptions(steps: Record<string, string>, cap = 50): string[]`. Sort only an all-numeric key set numerically, preserve insertion order otherwise, and apply `slice(0, cap)` after ordering. Do not mutate `steps`.

- [ ] **Step 4: Switch the component to the pure module**

  Import from `../editor/designSteps.ts`, delete the local exported function, keep the existing `StepEditors()` call unchanged, and do not export `stepOptions` from the component module.

- [ ] **Step 5: Observe GREEN and commit**

  Run the focused test, exact coverage reporter, `npx tsc -b`, build, CSP check, and lint. Assert lint reports exactly five inherited `blockInteractions.ts` `no-useless-escape` warnings and explicitly assert that the `DesignPanelSections.tsx` `react(only-export-components)` count is now zero because the component module exports components only. This task removes one inherited warning and must not worsen the remaining count. Format the three files, stage exactly them, commit with `refactor(editor): move design step options to a pure module`, and assert the exact commit path set.

---

### Task 6: Clear the generated-script lint warnings and enforce zero-warning lint

**Files:**

- Modify: `src/editor/blockInteractions.ts:256-259`
- Modify: `package.json` lint script

**Interfaces:**

- Consumes: the current source line inside `CAROUSEL_SCRIPT_BODY`, the emitted `CAROUSEL_SCRIPT_BODY` string, and oxlint’s supported `--deny-warnings` flag.
- Produces: the same emitted bytes, zero lint diagnostics, and `npm run lint` that fails on any future warning.

- [ ] **Step 1: Observe the decisive lint RED and capture the carousel hash**

  Run `npx oxlint --deny-warnings src/editor/blockInteractions.ts` through the guard with expected exit `1`. Assert five `eslint(no-useless-escape)` diagnostics at source line 257. Independently import `CAROUSEL_SCRIPT_BODY` from `src/editor/blockInteractions.ts` with Node `22.12.0`, hash its UTF-8 bytes with SHA-256, and assert the body contains `/d+(s*S+s*)d+/`; record both outputs before editing.

- [ ] **Step 2: Remove only the source-level escapes**

  Change the regex source line inside `CAROUSEL_SCRIPT_BODY` from:

  ```text
  /\d+(\s*\S+\s*)\d+/
  ```

  to:

  ```text
  /d+(s*S+s*)d+/
  ```

  The escapes are consumed by the template literal today; the emitted string currently contains `/d+(s*S+s*)d+/`. Do not repair or reinterpret the carousel regex in Stage 4.

- [ ] **Step 3: Prove the emitted bytes did not change**

  Re-run the same independent Node import/hash witness and assert its SHA-256 equals `5a44fd0b3012cbe87a2dad0c1c8f208629ea61214cd0f957dbff903a64d67182`. Assert `CAROUSEL_SCRIPT_BODY` still includes `/d+(s*S+s*)d+/` exactly. `EDITOR_SCRIPT` and `PREVIEW_SCRIPT` are not witnesses for this body.

- [ ] **Step 4: Make warnings fail the package lint gate**

  Change only the `lint` script to:

  ```json
  "lint": "oxlint --deny-warnings"
  ```

  Do not change dependencies or the lockfile. Run `npm run lint`; it must exit 0 with no warning lines after Step 2.

- [ ] **Step 5: Run neighbors, complexity comparison, and commit**

  Run focused script/CSP tests, exact coverage reporter, `npm run csp:check`, lint, types, build, and `complexity.mjs --base <task4-sha>`. Assert zero lint diagnostics, no coverage regression, and no protected-hash change. Format the two changed files, stage exactly `src/editor/blockInteractions.ts` and `package.json`, commit with `chore(editor): clear the generated script lint warnings`, and assert the exact path set plus an unchanged `package-lock.json`.

---

### Task 7: Normalize the three remaining inherited Prettier exceptions

**Files:**

- Modify: `e2e/canvasMeasurement.spec.ts`
- Modify: `e2e/typing.spec.ts`
- Modify: `src/editor/projectJson.test.ts`

**Interfaces:**

- Consumes: the three files after their inherited functional changes were committed by Tasks 3 and 4.
- Produces: the same token behavior with a green global Prettier check and `src/editor/projectJson.test.ts` still below 700 lines.

- [ ] **Step 1: Observe the exact global RED format list**

  Run `node node_modules/prettier/bin/prettier.cjs --list-different .` with expected exit `1`. Parse stdout and assert the exact three-path set:

  ```text
  e2e/canvasMeasurement.spec.ts
  e2e/typing.spec.ts
  src/editor/projectJson.test.ts
  ```

- [ ] **Step 2: Format only the three approved files**

  Run Prettier write on exactly those paths. Do not reformat unrelated files.

- [ ] **Step 3: Verify line counts and the green global gate**

  Assert line counts are `297`, `135`, and `699`; assert every file is at most 700. Run global Prettier check and the explicit `.cursor/rules/*.mdc` Markdown-parser check; both must exit 0.

- [ ] **Step 4: Prove that only formatting changed**

  Run `git diff -w --exit-code --` for the three paths with expected exit `0`. A nonzero result means content changed; stop and inspect rather than committing.

- [ ] **Step 5: Run affected tests and commit**

  Run `src/editor/projectJson.test.ts`, `e2e/canvasMeasurement.spec.ts`, and `e2e/typing.spec.ts`. Stage exactly the three paths, commit with `style: normalize the remaining tracked files`, and assert the exact path set.

---

### Task 8: Add the exact coverage, format, and aggregate quality gates

**Files:**

- Create: `scripts/stage4-coverage-reporter.mjs`
- Modify: `package.json:6-18`
- Modify: `.github/workflows/ci.yml:15-22`
- Verify unchanged: `package-lock.json`

**Interfaces:**

- Consumes: the externally probed reporter, existing Prettier/oxlint/TypeScript tooling, and the current CI order.
- Produces: exact coverage/count enforcement, global formatting including `.mdc`, zero-warning lint, `npm run check`, and the same gates in CI; no dependency or lockfile change.

- [ ] **Step 1: Observe the missing local format gate**

  Run `npm run format:check` with expected exit `1` and combined pattern `Missing script:\s*"format:check"`. Assert CI contains no `format:check` step yet.

- [ ] **Step 2: Promote the probed coverage reporter**

  Copy `stage4-coverage-reporter.mjs` byte-for-byte into `scripts/stage4-coverage-reporter.mjs`. Assert its SHA-256 equals the external helper hash. Keep the reporter’s environment overrides for a deliberate RED proof; defaults remain the exact Stage 4 floors/counts.

- [ ] **Step 3: Add the package scripts**

  Use these exact scripts:

  ```json
  "lint": "oxlint --deny-warnings",
  "format": "prettier --write . && prettier --write --parser markdown \".cursor/rules/*.mdc\"",
  "format:check": "prettier --check . && prettier --check --parser markdown \".cursor/rules/*.mdc\"",
  "test:coverage": "node --experimental-strip-types --experimental-test-coverage --test-coverage-lines=90 --test-coverage-branches=75 --test-coverage-functions=90 --test-reporter=spec --test-reporter-destination=stdout --test-reporter=./scripts/stage4-coverage-reporter.mjs --test-reporter-destination=stdout --test src/editor/*.test.ts src/export/*.test.ts src/components/*.test.ts",
  "check": "npm run format:check && npm run test:coverage && npm run lint && tsc -b"
  ```

  Do not change dependencies, engines, or the lockfile.

- [ ] **Step 4: Put the format gate before coverage in CI**

  Insert `- run: npm run format:check` immediately before the existing `npm run test:coverage` step. Do not modify the `image` or `policy` jobs.

- [ ] **Step 5: Prove the coverage gate can fail and pass**

  With `STAGE4_MIN_LINES=99.99` temporarily set, run `npm run test:coverage` with expected exit `1` and stderr pattern `STAGE4_COVERAGE_GATE_FAIL.*lines=.*below 99\.99`. Restore the environment. Then run it with defaults and expected exit `0` plus `STAGE4_COVERAGE_GATE_PASS`, at least 550 passed tests, and zero failed/cancelled/skipped/todo tests.

- [ ] **Step 6: Verify aggregate/local/CI order and lockfile immutability**

  Run `npm run format:check` and `npm run check`; assert exit 0. Assert `package-lock.json` has no diff. Parse only the `check:` job block in `.github/workflows/ci.yml`, bounded before the `image:` job, and assert this strictly increasing order:

  ```text
  npm ci
  npm run csp:check
  npm run format:check
  npm run test:coverage
  npm run lint
  npx tsc -b
  npm run build
  npm audit --omit=dev
  npx playwright install --with-deps chromium
  npm run test:e2e
  ```

  Assert the workflow still contains the mandatory `image` and `policy` jobs.

- [ ] **Step 7: Format and commit the quality gates**

  Format/check `scripts/stage4-coverage-reporter.mjs`, `package.json`, and `.github/workflows/ci.yml`. Stage exactly those three paths, commit with `ci: enforce exact coverage count and global format gates`, and assert the exact path set plus an unchanged lockfile.

---

### Task 9: Add a versioned persisted-trust envelope and fail closed on legacy sessions

**Files:**

- Modify: `src/editor/persist.ts:4-44`
- Modify: `src/editor/persist.test.ts:1-153`
- Modify trusted seeds in: `e2e/adobe.spec.ts`, `e2e/canvasFrame.spec.ts`, `e2e/canvasMeasurement.spec.ts`, `e2e/carousel.spec.ts`, `e2e/design.spec.ts`, `e2e/guides.spec.ts`, `e2e/menus.spec.ts`, `e2e/selectionToolbar.spec.ts`, `e2e/styleInspector.spec.ts`, `e2e/timeline.spec.ts`, `e2e/typing.spec.ts`, `e2e/workflows.spec.ts`
- Modify trusted seed in: `scripts/check-csp.mjs`

**Interfaces:**

- Consumes: `serializeSession(session: PersistedSession): string` and `parsePersistedSession(raw: string | null): PersistedSession | null`.
- Produces: `TRUST_SESSION_VERSION = 1`; every newly serialized session contains `trustVersion: 1`; parsing honors `trusted:true` only when that exact version is present.

- [ ] **Step 1: Add the failing legacy and unknown-version tests**

  Do not import a not-yet-existing `TRUST_SESSION_VERSION` constant in the RED file: that would abort module loading before the intended assertions run. Import `sanitizeProject` from `./projectJson.ts` and `parsePersistedSession` from `./persist.ts`, then construct the legacy and unknown-version envelopes directly as raw JSON strings: legacy omits `trustVersion`; unknown sets `trustVersion: 999`. Add tests named:

  ```text
  should load a legacy trusted session as untrusted when trustVersion is missing
  should load a session as untrusted when trustVersion is unknown
  ```

  Each creates a project and active page, builds raw JSON for `{ project, activePageId, trusted: true }` with the stated envelope, calls `parsePersistedSession(raw)`, and asserts the sanitized project and active page remain equal while `trusted === false`.

- [ ] **Step 2: Add current-version round-trip tests**

  Add:

  ```text
  should serialize the current trust version and restore a trusted session when the envelope is current
  should preserve untrusted status for a current-version session when trusted is false
  ```

  Call `serializeSession()` without adding a `trustVersion` property to its runtime input, parse the stored JSON, and assert the literal `trustVersion === 1`; then parse that JSON back. Do not import the future constant merely to make the RED file load. Assert trusted round trip `true` and untrusted round trip `false`.

- [ ] **Step 3: Observe the decisive RED**

  Run focused `persist.test.ts` with expected exit `1`. Assert output names both legacy/unknown-version failures and the missing stored `trustVersion` assertion; do not accept a generic nonzero exit or an import-time abort.

- [ ] **Step 4: Implement the minimal envelope**

  In `persist.ts`:

  1. export `const TRUST_SESSION_VERSION = 1`;
  2. write `trustVersion: TRUST_SESSION_VERSION` in `serializeSession()`;
  3. read `trustVersion?: unknown` in the parser’s local JSON type;
  4. honor trust only when `parsed.trusted === true && parsed.trustVersion === TRUST_SESSION_VERSION`.

  Keep the runtime `PersistedSession` shape and active-page validation unchanged. Do not delete or migrate legacy project content.

- [ ] **Step 5: Version the intentional trusted fixtures**

  Add `trustVersion: 1` to the same object literal as every intentional `trusted: true` in the 12 E2E files and `scripts/check-csp.mjs`. Run `trust-fixtures.mjs`; assert exactly 16 trusted object literals, all versioned, and no violations. The external `probe-timeline.mjs` legacy seed is excluded; assert its SHA-256 still matches Task 1 and do not edit it.

- [ ] **Step 6: Observe GREEN and commit**

  Run focused persistence/store tests, exact coverage, and E2E JSON stats. Format the listed paths, stage exactly them, commit with `fix(trust): reject legacy sessions without a trust version`, and assert the exact path set.

---

### Task 10: Make local project and demo trust transitions atomic

**Files:**

- Create: `src/editor/storeTypes.ts`
- Modify: `src/editor/store.ts:55-90,165-186`
- Modify: `src/editor/storeProject.ts:1-93`
- Modify: `src/editor/store.test.ts:16-33,174-251`

**Interfaces:**

- Consumes: the existing `commit(patch, coalesceId?)` ordering: apply the patch with `set()`, then call `persistProject()`.
- Produces: `ProjectCommitPatch` with explicit `projectTrusted?: boolean`; `setProject()` and `loadDemo()` set trust inside the commit patch.

- [ ] **Step 1: Make the test reset deterministic**

  Import `emptyHistory` from `./history.ts` and add `history: emptyHistory()` to the `reset()` state. This prevents history from leaking between tests and makes the undo/redo assertion independent of test order. Before every local-project/demo first-write scenario, explicitly call `reset({ projectTrusted: false })`; do not rely on another test having left an untrusted baseline.

- [ ] **Step 2: Add failing first-write tests**

  Add a descriptor-safe fake `localStorage` helper and tests named:

  ```text
  should persist a locally created project as trusted on its first write when setProject replaces an untrusted project
  should persist a demo project as trusted on its first write when loadDemo replaces an untrusted project
  should not promote trust when undo and redo restore project content
  ```

  The first two assert runtime `projectTrusted === true` and first stored JSON `trusted === true`. The undo/redo test starts untrusted, performs one update, then asserts undo and redo leave runtime and stored trust false.

- [ ] **Step 3: Observe the decisive RED**

  Run focused `store.test.ts` with expected exit `1`. Assert the two first-write tests fail on stored `trusted:false`; the undo/redo invariant test must pass on unchanged production.

- [ ] **Step 4: Type the commit patch without a module cycle**

  Create `src/editor/storeTypes.ts`:

  ```ts
  import type { Project } from './types.ts'

  export type ProjectCommitPatch = {
    project: Project
    selectedId?: string | null
    activePageId?: string | null
    projectTrusted?: boolean
  } & Record<string, unknown>
  ```

  Import it type-only in `store.ts` and `storeProject.ts`. `storeTypes.ts` depends only on `types.ts`; add no runtime back-edge.

- [ ] **Step 5: Put local trust inside the same commit patch**

  In `storeProject.ts`, add `projectTrusted: true` to the `commit()` patch in `loadDemo()` and `setProject()`, then delete both later `set({ projectTrusted: true })` calls. Document that `setProject()` installs a locally created project and is not a generic imported/shared setter. Keep `importProjectJson()` unchanged with `projectTrusted:false` in its import patch.

- [ ] **Step 6: Observe GREEN, compare complexity, and commit**

  Run focused store/persistence tests, types, exact coverage, and `complexity.mjs --base <task4-sha>`. Format the four paths, stage exactly them, commit with `fix(trust): persist local project trust atomically`, and assert the exact path set.

---

### Task 11: Guard local SVG uploads with the existing asset-safety gate

**Files:**

- Modify: `src/editor/assets.ts:33-62,252-277`
- Modify: `src/editor/assets.test.ts:1-182`
- Create: `src/editor/storeAssets.test.ts`
- Modify: `src/editor/i18n.test.ts:1-52`
- Modify: `src/editor/locales/ar.ts:118-124`
- Modify: `src/editor/locales/en.ts:120-126`

**Interfaces:**

- Consumes: `isSafeAsset(mimeType: string, src: string): boolean` and `readFileAsAsset(file: File)`.
- Produces: `AssetError` includes `unsafe-content`; a local upload whose bytes fail `isSafeAsset()` returns `{ ok:false, error:'unsafe-content' }` and never creates/replaces an asset.

- [ ] **Step 1: Add failing upload-boundary tests**

  Add a descriptor-safe `installFakeFileReader(result)` and structural `fileStub(name,type,size)` helper. Use the existing `createUtf16SvgDataUrl(HOSTILE_SVG, 'LE')`. Name the cases `should reject hostile UTF-8 SVG when local upload is unsafe`, `should reject hostile UTF-16LE BOM SVG when local upload is unsafe`, `should accept benign SVG when local upload passes the safety gate`, `should accept benign PNG when local upload passes MIME and size checks`, and `should report reader failure when FileReader rejects`. Assert exact result objects, including:

  ```text
  hostile UTF-8/UTF-16 => { ok:false, error:'unsafe-content' }
  benign SVG => { ok:true, asset:{ name:'benign.svg', mimeType:'image/svg+xml', src:<expected> } }
  benign PNG => { ok:true, asset:{ name:'benign.png', mimeType:'image/png', src:'data:image/png;base64,AA==' } }
  reader failure => { ok:false, error:'read-failed' }
  ```

  Restore the original `FileReader` descriptor in `finally`. Do not add a DOM dependency or a production reader-injection parameter. Claim only BOM-bearing UTF-16 coverage represented by a base64 data URL.

- [ ] **Step 2: Add failing store-level add and replace tests**

  Create `src/editor/storeAssets.test.ts` with its own descriptor-safe reader helper and a local reset that includes `history: emptyHistory()`, `projectTrusted: false`, and `locale: 'en'`. Name the cases `should leave the project unchanged when hostile add is rejected` and `should preserve the existing asset when hostile replacement is rejected`. For add, assert the hostile upload returns `null`, leaves the project referentially unchanged, creates no asset, and sets the English unsafe-content error. For replacement, seed one PNG asset and assert a hostile replacement returns `false` and preserves the old bytes, name, MIME type, asset count, project reference, and error.

- [ ] **Step 3: Observe the decisive RED**

  Run `src/editor/assets.test.ts` and `src/editor/storeAssets.test.ts` with expected exit `1`. Assert output names the hostile UTF-8/UTF-16 and replacement-preservation failures; do not accept a generic nonzero exit.

- [ ] **Step 4: Add the minimal upload guard**

  In `assets.ts`:

  1. change `AssetError` to `'too-large' | 'unsupported-type' | 'read-failed' | 'unsafe-content'`;
  2. after a non-empty `FileReader.onload` source exists, call `isSafeAsset(file.type, src)`;
  3. resolve `{ ok:false, error:'unsafe-content' }` when false;
  4. keep MIME allowlist, byte cap, benign SVG, PNG/JPEG/GIF/WebP/font behavior, and returned asset shape unchanged.

- [ ] **Step 5: Add exact localized messages**

  Add:

  ```text
  ar: error.asset.unsafe-content = محتوى الملف غير آمن
  en: error.asset.unsafe-content = The file contains unsafe content
  ```

  Assert the exact strings in `i18n.test.ts` with an explicit `'ar'` and `'en'` locale, not only key presence; do not rely on the process default locale.

- [ ] **Step 6: Observe GREEN and commit**

  Run focused upload/i18n/export tests, exact coverage, and complexity comparison. Format the six paths, stage exactly them, commit with `fix(security): guard local SVG uploads`, and assert the exact path set.

---

### Task 12: Deduplicate the hostile namespace SVG fixture

**Files:**

- Modify: `src/export/site.test.ts:9-19,134-243`

**Interfaces:**

- Consumes: the existing import/export assertions for `evil-ns.svg`.
- Produces: one shared hostile namespace data-URL constant used by both imported-project and hostile-export fixtures.

- [ ] **Step 1: Add the shared fixture without changing assertions**

  Define at module scope:

  ```ts
  const HOSTILE_NAMESPACE_SVG =
    'data:image/svg+xml,' +
    encodeURIComponent('<svg:script xmlns:svg="http://www.w3.org/2000/svg">alert(5)</svg:script>')
  ```

  Replace both duplicated `src` expressions with this constant. Keep asset ids, names, expected kept ids, exported paths, and HTML-absence assertions unchanged.

- [ ] **Step 2: Run the export test and commit**

  Run `src/export/site.test.ts`; assert exit 0 and no duplicate inline hostile namespace markup. Format the file, stage exactly it, commit with `test(export): deduplicate the hostile namespace SVG fixture`, and assert the exact path set.

---

### Task 13: Reconcile governance with the measured Stage 4 baseline

**Files:**

- Modify: `AGENTS.md`
- Modify: `README.md`
- Modify: `docs/SETUP.md`
- Modify: `docs/DISCUSSIONS.md`
- Modify: `scripts/check.sh`
- Modify: `.ai/rules/testing.md`
- Modify: `.ai/rules/quality.md`
- Modify: `.ai/rules/code-style.md`
- Modify: `.ai/rules/deployment.md`
- Modify: `.ai/rules/security.md`
- Modify: `.ai/rules/project.md`
- Modify: `.ai/rules/i18n.md`
- Modify: `tasks/BACKLOG.md`
- Modify: `tasks/README.md`
- Modify: `tasks/D1-prettier-normalization.md`
- Modify: `.cursor/rules/project-conventions.mdc`
- Modify: `.claude/CLAUDE.md`
- Modify: `.github/copilot-instructions.md`
- Modify: `.junie/guidelines.md`
- Modify if the fresh value differs: `.github/instructions/tests.instructions.md`
- Verify only: `.aider.conf.yml`
- Verify only: historical `tasks/A1-*` through `tasks/D3-*` records that do not contain `D1-prettier-normalization.md`
- Verify only: `docs/PROJECT_REVIEW-2026-12-12.md`, `docs/research/2026-12-12-svg-execution-context.md`

**Interfaces:**

- Consumes: the fresh Node 22.12 measurement matrix from Step 1 and the implemented trust/upload contracts.
- Produces: governance that names only observed values, uses one aggregate quality command, and distinguishes bounded W1 from complete SVG safety.

- [ ] **Step 1: Capture the fresh measurement matrix before editing governance**

  Under Node 22.12, run through the guard:

  ```text
  npm run format:check
  npm run check
  npm run lint
  npx tsc -b
  npm run build
  npm run csp:check
  npm audit --omit=dev
  node node_modules/@playwright/test/cli.js test --reporter=json
  complexity.mjs --base <task4-sha>
  ```

  Parse the coverage reporter JSON for exact unit count/coverage, parse Playwright JSON for `stats.expected`, `unexpected`, `flaky`, and `skipped`, independently count specs with `Get-Stage4PlaywrightSpecCount`, and parse complexity JSON for the largest file/function and zero new violations. Record all decisive values. Do not copy Stage 3 values unless the fresh Node 22.12 output matches them.

- [ ] **Step 2: Update shared quality/testing/helper baselines**

  In `AGENTS.md`, `README.md`, `.ai/rules/testing.md`, `.ai/rules/quality.md`, `.ai/rules/code-style.md`, `.ai/rules/deployment.md`, `.ai/rules/project.md`, `.ai/rules/i18n.md`, `tasks/BACKLOG.md`, and `tasks/README.md`:

  - use the exact fresh unit/E2E counts and coverage values;
  - state zero total lint warnings and use `npm run format:check` as the global command;
  - state global Prettier is green with no exceptions and explicitly covers `.cursor/rules/*.mdc` with the Markdown parser;
  - in `.ai/rules/project.md`, state that the release acceptance command is `npm audit --omit=dev`; record a full `npm audit` as supplemental evidence only, without changing the approved production-dependency gate;
  - in `.ai/rules/i18n.md`, correct the stale dictionary location to `src/editor/locales/ar.ts` and `src/editor/locales/en.ts`; state that both files must contain every key, and do not claim the dictionaries live in `src/editor/i18n.ts`;
  - state the measured largest source/test file and keep it below 700 lines;
  - retain historical Waves and Stage 3 closure rows;
  - remove active `git add -A` examples and replace them with explicit path staging.

  In `tasks/D1-prettier-normalization.md`, state that the final inherited exceptions were normalized in the Stage 4 formatting commit and insert the actual Task 7 commit SHA. Replace its old CI order and broad staging commands with the current order and explicit paths; do not preserve `git add -A` as an executable example.

  In `README.md` and `docs/SETUP.md`, advertise `npm run check` as the single aggregate gate. In `scripts/check.sh`, preserve root lookup/bootstrap, change the comment to exactly `Run the aggregate project quality gate.`, and replace the three separate gate commands with `npm run check`.

  In `.ai/rules/deployment.md`, state exactly:

  ```text
  npm ci → npm run csp:check → npm run format:check → npm run test:coverage → npm run lint → npx tsc -b → npm run build → npm audit --omit=dev → npx playwright install --with-deps chromium → npm run test:e2e
  ```

  State separately that the workflow also has mandatory `image` and `policy` jobs.

- [ ] **Step 3: Update trust/upload contracts without overstating them**

  In `.ai/rules/security.md`, `AGENTS.md`, and `README.md`:

  - replace the statement that `readFileAsAsset()` bypasses the guard with the new upload-boundary fact;
  - state that import, export, and local upload use the same bounded `isSafeAsset()` gate;
  - state that it rejects the existing scripted-element and event-handler shapes, including supported UTF-8/UTF-16 BOM forms;
  - retain that this is not a complete SVG/XML sanitizer and make no claim about CSS/URL, `foreignObject`, XXE, or browser-wide safety;
  - state that a rejected replacement preserves previous asset bytes and name;
  - state that persisted trust requires `trustVersion === 1` and legacy/unknown sessions retain content but fail closed;
  - state that local project/demo trust is persisted atomically with the first write, while imports remain untrusted;
  - reconcile the dependency section with `.ai/rules/project.md`: the release acceptance gate is `npm audit --omit=dev`; a full `npm audit` may be recorded as supplemental evidence, and the historical A3 statement about zero high vulnerabilities remains explicitly historical rather than a new claim.

  In `README.md`, correct the editor-canvas policy: both editor and share canvases use `sandbox="allow-scripts"` without `allow-same-origin` and communicate through the measured `postMessage` bridge.

- [ ] **Step 4: Update pointer files and decision log**

  In `.cursor/rules/project-conventions.mdc`, `.claude/CLAUDE.md`, `.github/copilot-instructions.md`, `.junie/guidelines.md`, and `.github/instructions/tests.instructions.md`:

  - replace targeted format commands with `npm run format:check`;
  - replace raw coverage commands that omit `src/components/*.test.ts` with `npm run test:coverage`;
  - replace stale unit/coverage/warning values only with fresh measurements;
  - do not duplicate full testing policy.

  Append a dated Stage 4 entry to `docs/DISCUSSIONS.md` recording policy only: approved scope; Commit+PR without automatic merge; fail-closed legacy sessions; atomic local trust; bounded upload guard; remote `image`/`policy` mandatory and local Docker optional. Do not claim the PR, CI, image, policy, or clean checkout has succeeded.

- [ ] **Step 5: Add the Stage 4 implementation-status row without a circular claim**

  In `tasks/BACKLOG.md`, add after the Stage 3 closure table:

  ```markdown
  ### Stage 4 Implementation — 2026-12-14

  | Status | ID  | Closure                                                  | Evidence                                            |
  | ------ | --- | -------------------------------------------------------- | --------------------------------------------------- |
  | `[ ]`  | S4  | Release-readiness implementation and governance complete | PENDING REPORT REVIEW — final acceptance is Task 16 |
  ```

  In `tasks/README.md`, add `S4` with exact focus text `Release readiness and trust contracts`. The row must not claim that the report, PR, remote jobs, or clean checkouts passed before those facts exist. Criterion 13 remains **PENDING REPORT REVIEW** until Task 16.

- [ ] **Step 6: Format and review the governance diff**

  Format/check the ordinary Markdown set, then format/check `.cursor/rules/project-conventions.mdc` separately with `--parser markdown`. Run `git diff --check` on the governance paths. Re-run Step 1 and assert the measured values still match the governance text.

- [ ] **Step 7: Commit the governance reconciliation**

  Stage only paths that actually changed, assert the exact committed path set, and commit with `docs: reconcile governance with the Stage 4 release baseline`. Do not stage the unchanged verify-only files. This commit’s SHA is the initial RC candidate.

---

### Task 14: Build the implementation RC and obtain independent code acceptance

**Files:**

- Modify only when a reviewer finding requires it: the file that owns the finding
- Create externally: `C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-sdd\rc-evidence.md`

**Interfaces:**

- Consumes: all implementation and governance commits through Task 13.
- Produces: a reviewed RC SHA with a fresh full matrix and unchanged protected Stage 4 hashes.

- [ ] **Step 1: Run the complete local acceptance matrix**

  Through the guard under Node 22.12, run `npm run format:check`, `npm run check`, `npx tsc -b`, `npm run build`, `npm run csp:check`, `npm audit --omit=dev`, the Playwright JSON E2E run, the canvas benchmark, `complexity.mjs --base <task4-sha>`, and `git diff --check`. Also run full `npm audit` as supplemental evidence and label it non-gating; never substitute its result for `npm audit --omit=dev`. Parse coverage/count and both Playwright stats/spec counts; assert exact coverage/count/E2E/complexity results and zero lint warnings.

- [ ] **Step 2: Compare the Stage 4 protected hashes**

  Re-run the four protected-file hashes and the three emitted-script hashes captured in Task 4. Any mismatch blocks the RC until reviewed and explicitly dispositioned.

- [ ] **Step 3: Dispatch fresh Standards and Spec reviewers**

  Give each read-only reviewer the approved design, this plan, the commit range from the inherited baseline through Task 13, the fresh matrix, the approved attribution matrix/commits, protected-hash comparison, and raw-log paths. Ask only for correctness, security, trust, scope, test, hash, release-evidence, or governance defects.

  At this stage review criteria `1–10` and `14–15`. Mark criteria `11–13` explicitly **PENDING REMOTE RELEASE EVIDENCE** or **PENDING REPORT REVIEW** as applicable. Each reviewer classifies findings as `Critical`, `Important`, or `Minor`, cites file/line evidence, and ends with `PASS` only when no Critical/Important finding remains open.

- [ ] **Step 4: Resolve valid findings in their owning files**

  For a production finding, add/strengthen a regression test, observe RED on pre-fix code, apply the minimum fix, and observe GREEN. For a documentation finding, change only the affected evidence. Re-run the focused test and complete Step 1 matrix after every accepted production fix. Commit each valid fix with a scoped conventional message; do not amend prior commits.

- [ ] **Step 5: Re-sync governance after accepted fixes**

  Re-run Task 13 Step 1 after every accepted production or documentation fix. If a measured count, coverage value, command, trust fact, upload fact, or protected-file statement changed, update the owning governance file and commit that narrow documentation correction before freezing the RC. Re-run the Standards/Spec reviewers after the re-sync; no open Critical/Important finding may remain.

- [ ] **Step 6: Freeze the RC SHA and evidence**

  Record final RC SHA, commit list, matrix output, reviewer verdicts, finding dispositions, protected hashes, complexity result, and `git status --short --untracked-files=all` in `rc-evidence.md`. Expected source status contains only the two deliberately retained untracked artifacts. Record RC acceptance as conditional until final PR-head evidence exists.

---

### Task 15: Push the RC, open the PR, and prove remote CI plus an RC clean checkout

**Files:**

- No repository file changes unless GitHub metadata requires a body correction.
- Create externally: `C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-sdd\pr-body.md`
- Create externally: `C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-sdd\rc-clean-checkout.txt`

**Interfaces:**

- Consumes: the reviewed RC SHA from Task 14.
- Produces: a pushed branch, one open PR to `main`, green `check`/`image`/`policy` jobs, and a green clean checkout of the RC.

- [ ] **Step 1: Push the current branch without force**

  Through the guard, run `git push -u origin feat/a11y-editor-chrome-2026-12-12`. If authentication fails, record the exact error and stop for owner authentication; do not claim a remote result.

- [ ] **Step 2: Open one PR to `main`**

  Require `gh auth status` exit 0. Before creating a PR, run `gh pr list --repo NadimShams-Eldin/WebBuilder --head feat/a11y-editor-chrome-2026-12-12 --state all --json number,state,url` through the guard and assert the returned array is empty, so the release uses exactly one PR rather than silently creating a second one. Write the PR body from verified RC evidence: baseline; seven inherited commit groups; Stage 4 commit groups; fresh matrix; B1–B3 contracts; bounded SVG limitation; rollback; and future report path `docs/PROJECT_REVIEW-2026-12-14.md`.

  Run `gh pr create --base main --head feat/a11y-editor-chrome-2026-12-12 --title "Stage 4: release readiness and trust model completion" --body-file <pr-body>`. Then run `gh pr view --repo NadimShams-Eldin/WebBuilder --json state,number,baseRefName,headRefName,headRefOid,url,isDraft,mergedAt` through the guard, parse the JSON, and assign `$prNumber = [int]$pr.number`. Assert that `$prNumber` is greater than zero and that the PR is open, targets `main`, uses the expected branch, has `headRefOid === $rcSha`, is not draft, and has no `mergedAt`. Record `$prNumber` and the PR URL in the external ledger before using either value as run-selection input.

- [ ] **Step 3: Wait for and record all remote jobs**

  Run `$run = Wait-GitHubPullRequestRun -Sha $rcSha -PrNumber $prNumber -Repository 'NadimShams-Eldin/WebBuilder' -TimeoutMinutes 30`. The helper filters `event=pull_request` and the exact SHA, fetches each candidate’s Actions API object, and selects the newest attempt whose `pull_requests[].number` is the requested PR; multiple unrelated candidates must not fail the poll. Then run `Assert-GitHubPullRequestRun -RunId ([int]$run.id) -Sha $rcSha -PrNumber $prNumber -Repository 'NadimShams-Eldin/WebBuilder'` to watch, fetch the API’s actual latest `run_attempt`, and assert run ID, exact SHA, `pull_requests[].number`, PR head ref/SHA, base `main`, open/unmerged PR state, and the exact job set `check`, `image`, `policy` all concluded `success`. Record the returned run ID, attempt, URL, and job conclusions in the external ledger.

  If a run fails, preserve its raw logs, rerun that exact run ID, and repeat selection/assertion against the new attempt. Do not accept a push event, another SHA, or a different PR as evidence.

- [ ] **Step 4: Clone and verify the RC in a clean checkout**

  Use a fresh path `C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-clean-rc`; assert it does not exist before cloning. Clone the branch, check out the exact RC SHA, and assert `git rev-parse HEAD === $rcSha`. Set `CI=1`, assert port 4321 is free, and run `Invoke-Stage4SnapshotGate -Profile final -MinimumE2ETests 121 -InstallPlaywright` with zero lint-warning keys, zero ordinary format exceptions, and zero MDC format exceptions. Require the returned actual unit count `550+`, coverage at least `97.24/85.13/94.73`, and actual E2E count `121+`. Finally assert `git status --porcelain` is empty.

- [ ] **Step 5: Run the optional local production-image supplement**

  If Docker is available, build and serve the image, then run `node scripts/check-csp.mjs http://localhost:8080`. Record raw logs. If Docker is unavailable, record that fact; do not treat it as a Stage 4 failure because remote `image` and `policy` passed.

---

### Task 16: Write the Stage 4 report, review it, and prove the final PR head

**Files:**

- Create: `docs/PROJECT_REVIEW-2026-12-14.md`
- Modify only the report when a report-reviewer finding requires it
- Update externally: `C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-sdd\progress.md`

**Interfaces:**

- Consumes: RC SHA, RC PR URL, RC CI run/attempt, RC clean-checkout output, Task 14 reviews, and the full local matrix.
- Produces: one reviewed Stage 4 report, one docs-only final commit, green final-head CI, a green final-head clean checkout, and a final external ledger entry.

- [ ] **Step 1: Write the RC evidence report**

  Create `docs/PROJECT_REVIEW-2026-12-14.md` with these sections in order:

  1. **State header** — project path, branch, RC SHA, commit state, owner decisions, starting inventory.
  2. **Ledger of completed work** — one row per task: work, files, decisive command/output, raw-log path, status.
  3. **Focused RED/GREEN evidence** — exact failing test/output pattern, exit code, then the passing command/output for B1–B3 and the quality gates.
  4. **Trust contracts** — B1 version envelope, B2 atomic local trust, B3 bounded upload guard, with exact tests.
  5. **Quality and provenance** — inherited attribution, lint/format gates, exact coverage/count/E2E values, protected hashes, complexity comparison, and retained local artifacts.
  6. **Release evidence** — RC SHA, PR URL, CI run ID/attempt/URL, exact job names/conclusions, and RC clean-checkout SHA/result.
  7. **Deviations and residual risks** — decision, reason, status, exact open question; keep complete SVG safety, browser matrix, cloud publishing, DOM runner, and CSP/sandbox changes out of scope.
  8. **Not verified** — anything without fresh evidence.
  9. **Acceptance verdict** — `VERIFIED` evidence separate from the bounded verdict; do not claim final-head CI inside the report.
  10. **Rollback** — `git revert <sha>` per commit and path-scoped `git restore`; no reset/clean.
  11. **Reuse pointers** — session, commit, import, asset, canvas, formatting, and release boundaries.

  Use only observed output. Include the PR URL and raw-log references. Do not estimate counts or write a success claim for a command that did not run.

- [ ] **Step 2: Obtain independent report acceptance**

  Dispatch two fresh read-only reviewers. The Standards reviewer checks report claims against commands, repository rules, raw logs, and protected hashes. The Spec reviewer checks criteria `1–10` and `14–15`, confirms criteria `11–12` are pending final-head evidence, and confirms the report itself satisfies criterion 13. Each returns `PASS` only when no Critical/Important finding remains open.

  Fix valid report findings inside the report, rerun its formatting checks, and record exact verdict/disposition in the report and external ledger. If either reviewer finds an implementation defect, stop: return to Task 14, fix and re-review, rebuild the RC, and repeat Tasks 14–15 before writing the final report. The final docs-only commit must remain the only difference between RC and final PR head.

- [ ] **Step 3: Commit the report alone**

  Format/check the report, stage exactly `docs/PROJECT_REVIEW-2026-12-14.md`, commit with `docs: record Stage 4 release acceptance`, and assert the commit’s exact path set contains only that file.

- [ ] **Step 4: Push the docs-only final commit and wait for final-head CI**

  Push without force; assert the final HEAD SHA. Run `$run = Wait-GitHubPullRequestRun -Sha $finalHeadSha -PrNumber $prNumber -Repository 'NadimShams-Eldin/WebBuilder' -TimeoutMinutes 30`, then `Assert-GitHubPullRequestRun -RunId ([int]$run.id) -Sha $finalHeadSha -PrNumber $prNumber -Repository 'NadimShams-Eldin/WebBuilder'`. The selected API run must have the exact final head SHA, `pull_requests[].number === $prNumber`, matching PR head ref/SHA, base `main`, and the recorded run ID/attempt; require `check`, `image`, and `policy` all `success`. Record this result in the external ledger and GitHub PR metadata, not by rewriting the report to contain its own result.

- [ ] **Step 5: Verify the final PR head in a clean checkout**

  Use a fresh path `C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-clean-final`; assert it does not exist before cloning. Clone, check out the exact final SHA, assert the SHA, set `CI=1`, assert port 4321 is free, run `Invoke-Stage4SnapshotGate -Profile final -MinimumE2ETests 121 -InstallPlaywright` with zero lint warnings, zero ordinary format exceptions, and zero MDC format exceptions, and require actual unit count `550+`, coverage at least `97.24/85.13/94.73`, and actual E2E count `121+`. Assert `git status --porcelain` is empty.

- [ ] **Step 6: Verify criteria 11–12 and update PR metadata**

  Re-read the PR and final run through the guard. Assert the PR remains open, targets `main`, uses the expected branch, has `headRefOid === $finalHeadSha`, is not draft, and is not merged. Assert the final run’s exact SHA/attempt/jobs and the final clean-checkout’s exact SHA/empty status. Record criteria 11–12 and criterion 13’s report-review verdict in the external ledger.

  Append to `pr-body.md` and update the PR body with:

  ```text
  ## Final PR-head evidence

  - Report: `docs/PROJECT_REVIEW-2026-12-14.md`
  - Final SHA: <exact SHA>
  - CI run: <run id>, attempt <attempt>
  - Clean checkout: passed at <exact SHA>
  ```

  If `gh` is unauthenticated, provide the exact body text and ask the owner to paste it into the PR UI; do not claim metadata was updated. If final CI or clean checkout fails, keep the verdict conditional and repeat the failed infrastructure check or return to Task 14 for an implementation fix.

- [ ] **Step 7: Close the external ledger and report the bounded verdict**

  Update `progress.md` with:

  - RC SHA, RC PR URL, RC CI/attempt/jobs, and RC clean-checkout evidence;
  - final docs-only SHA, final CI/attempt/jobs, and final clean-checkout evidence;
  - reviewer verdicts and finding dispositions;
  - criteria 11–13 verdict, PR URL, PR-body update evidence, and raw-log paths;
  - rollback commands;
  - the two retained local untracked artifacts;
  - the exact bounded Stage 4 verdict.

  The final response to the owner must state that the PR is open and unmerged, identify the final SHA, report the three remote jobs and both clean checkouts, and preserve every residual limitation. Do not claim merge or release publication unless a later owner action proves them.

---

## Final PR-head evidence

The final external ledger entry must contain, at minimum:

```text
PR URL and number
PR base/head/head SHA/open/unmerged state
RC SHA
RC CI run ID + attempt + URL + check/image/policy conclusions
RC clean-checkout path + exact SHA + empty status
Final docs-only SHA
Final CI run ID + attempt + URL + check/image/policy conclusions
Final clean-checkout path + exact SHA + empty status
Standards/Spec/report-review verdicts and dispositions
Criteria 1–15 verdict
Raw evidence-log root
Retained local artifacts
Bounded residual limitations
```
