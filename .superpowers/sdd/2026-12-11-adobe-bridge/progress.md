# SDD ledger — plan: docs/superpowers/plans/2026-12-11-adobe-bridge.md

Spec: docs/superpowers/specs/2026-12-11-adobe-bridge-design.md (approved 2026-12-11).
Branch ruling (carried): the work lands on `main` directly (PR #1 merged 2026-12-11; the hotfix branch is gone).
Environment ruling (carried): the skill's bash scripts do not run on this Windows/pwsh environment — the workspace, briefs and task gates are executed inline.
Execution: native (the owner's standing method in this project; the plan itself is the brief).
Pre-flight: Task 2 consumes Task 1's parseThemeBlock/mergeDesign — linear, no conflict. One ruling pre-emptively:
- Ruling (pre-flight): the tool's export format is the contract and it is read-only — the extension at C:\Users\Administrator\AppData\Roaming\Adobe\CEP\extensions\web-ready-sizer-v3 is NOT modified by this plan (it lives outside the repo); the bridge reads exactly what its buildTailwindThemeCss writes today.