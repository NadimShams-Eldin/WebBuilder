# SDD ledger — plan: docs/superpowers/plans/2026-12-06-toggle-tabs-blocks.md

Ruling: skill scripts (task-start/task-done/review-package) do not run on this Windows/pwsh environment — the ledger, briefs and task gates are executed inline instead, per the skill's intent.

Pre-flight: Task 2 consumes Task 1 (NodeType 'toggle' + defaults); Task 3 consumes Task 1's props names; Task 5 consumes Task 4 (container type). No conflicts: names and signatures match across tasks. Tasks 2 and 5 both write src/editor/renderBlocks.ts sequentially (same file, no parallel conflict).
Task 1+2: complete (Ruling: committed together — adding a NodeType makes render.ts exhaustiveness red until the render case lands, so the type task and the render task share one commit to keep every commit at full green gates. Ruling: the plan named createNode.test.ts which does not exist; the default/container tests live in render.test.ts instead. Ruling: the escaped-label assertion builds its expected string at runtime because HTML entities do not survive being written into files in this environment.)
