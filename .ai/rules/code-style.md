# Code Style

## Automated Formatting

- **Formatter:** Prettier 3.9
- **Config:** `.prettierrc.json` — no semicolons, single quotes, print width 100, trailing commas
- **Format:** `npx prettier --write "src/**/*.{ts,tsx,css}"` (targeted files during a task)
- **Check:** `npx prettier --check "src/**/*.{ts,tsx,css}"` (global gate after task D1)
- Format only the files you change. Do not reformat unrelated files in a feature PR.
- Use LF line endings. The repository is checked out with CRLF on Windows; Prettier must use `endOfLine: "lf"` after task D1.

## Linting

- **Linter:** oxlint 1.81
- **Config:** `.oxlintrc.json` — plugins `react`, `typescript`, `oxc`; React hooks are errors
- **Lint:** `npm run lint`
- Zero-warning policy. Fix the cause instead of suppressing.
- Suppress only with a comment that explains why the rule is wrong for this line.

## Type Checking

- **Type checker:** TypeScript 6
- **Config:** `tsconfig.app.json`, `tsconfig.node.json`, `tsconfig.json`
- **Check:** `npx tsc -b`
- Test files are currently excluded from `tsc -b`; task B1 adds `tsconfig.test.json` to the project references, so the existing CI `npx tsc -b` step will type-check tests too.
- Write strict-compatible code even before `strict` is enabled: no implicit `any`, no unchecked nullable access, no unused locals or parameters.
- Use `import type { ... }` for type-only imports (`verbatimModuleSyntax` is enabled).
- Use explicit `.ts` / `.tsx` extensions in imports (`allowImportingTsExtensions`).

## Naming

### Variables and Functions

- `camelCase`, verbs for functions: `createNode`, `renderPageHtml`, `sanitizeProject`.
- Boolean names read as predicates: `isContainerType`, `hasScrollAnimation`, `canGoBack`.

### Types and Interfaces

- `PascalCase`, no `I` prefix: `Node`, `Project`, `PublishResult`.
- Prefer discriminated unions for result types (`{ ok: true; ... } | { ok: false; ... }`).

### Constants

- `UPPER_SNAKE_CASE` for module-level constants: `MAX_SHARE_HASH_LENGTH`, `PROJECT_JSON_STORAGE_KEY`.
- Local constants stay `camelCase`.

## Imports

- Order: external packages, then editor modules, then components, then relative styles.
- No path aliases; use relative paths.
- Prefer named exports. The root `App.tsx` is the only default export.
- Avoid circular imports; if two modules depend on each other, extract shared types/helpers.

## Documentation Comments

- Document exported functions with a short sentence describing behavior and side effects.
- Explain "why" in inline comments, not "what".
- Do not add comments that restate the code.
- Security-sensitive code (sanitizers, iframe messaging, storage) must explain the threat it blocks.

## Do / Don't

| Do                                     | Don't                                             |
| -------------------------------------- | ------------------------------------------------- |
| Use `import type` for types            | Import types as runtime values                    |
| Keep functions under 120 lines         | Grow a single store callback to hundreds of lines |
| Use early returns                      | Nest conditionals deeply                          |
| Format changed files before committing | Reformat the whole repo inside a feature PR       |
| Keep comments about intent             | Add noise comments like `// increment i`          |
