---
applyTo: '**/*.test.ts'
---

Follow the testing conventions in `.ai/rules/testing.md`.

- Use `node:test` and `node:assert/strict`.
- One behavior per test; name it `should {behavior} when {condition}`.
- Tests must be deterministic: inject time and storage, never touch real `localStorage`.
- Every bug fix needs a regression test; every security fix must assert the malicious output is blocked.
- Coverage must not decrease (baseline 97.24% lines).
- Run `npm test` before committing.
