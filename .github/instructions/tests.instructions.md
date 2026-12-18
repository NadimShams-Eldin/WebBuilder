---
applyTo: '**/*.test.ts'
---

Follow the testing conventions in `.ai/rules/testing.md`.

- Use `node:test` and `node:assert/strict`.
- One behavior per test; name it `should {behavior} when {condition}`.
- Tests must be deterministic: inject time and storage, never touch real `localStorage`.
- Every bug fix needs a regression test; every security fix must assert the malicious output is blocked.
- Coverage must not decrease (baseline 97.59% lines / 85.15% branches / 95.23% functions, 571 unit tests).
- Run `npm run test:coverage` before committing.
