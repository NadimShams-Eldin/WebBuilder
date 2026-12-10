# SDD ledger — plan: docs/superpowers/plans/2026-12-11-carousel-block.md

Spec: docs/superpowers/specs/2026-12-11-carousel-design.md
Branch ruling (new): the carousel work happens on `main` directly — PR #1 was merged on 2026-12-11 (b3d166e), so the hotfix branch's purpose ended; the owner's standing "one branch" ruling now points at main. The remote hotfix branch was deleted by GitHub at the merge and the local one deleted after checkout main.
Environment ruling (carried): the skill's bash scripts do not run on this Windows/pwsh environment — the workspace, briefs and task gates are executed inline.
Execution: native (the owner delegated: «اختر أنت واصنع ما تراه مناسب واختتم» — the design doc and this plan are the record; no per-task check-in).
Pre-flight: no shared interfaces across tasks beyond the type → schema → render → script chain, which is linear by construction. One conflict found and ruled:
- Ruling (pre-flight): adding `CAROUSEL_SCRIPT_BODY` to `pageRuntimeScriptCombos` changes the CSP hash set, so `npm run csp:generate` must run in Task 3 before `csp:check` can pass. The plan already orders this; the ledger records it so the check's failure is not mistaken for a defect.