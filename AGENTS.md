# AGENTS.md

## Tech stack
- TypeScript (strict mode) on Node.js LTS
- Package manager: npm (commit `package-lock.json`; do not switch managers)
- Lint: ESLint (`eslint.config.js`, typescript-eslint strict type-checked) · Test: Vitest · Typecheck: `tsc --noEmit`
- TypeScript is pinned to 6.0.x: typescript-eslint does not support TypeScript 7 yet. Do not upgrade it until it does.

## Verification (run before reporting work as done)
```sh
npm ci              # install exact locked deps
npm run build       # compile
npm run typecheck   # tsc --noEmit
npm run lint        # eslint .
npm test            # vitest run
```
- All five must pass. If one fails, fix it or report the exact failure. Never claim success without passing output.
- Do not disable lint rules, add `@ts-ignore`/`any`, or skip tests to make checks pass.

## Scope: minimal diffs
- Change only what the task requires. No drive-by refactors, renames, reformatting, or dependency upgrades.
- Match existing style, structure, and naming.
- Add a dependency only when it is clearly needed, and say why.
- Do not touch unrelated files, generated files, or lockfiles unless the task requires it.
- Leave existing uncommitted changes alone.

## Testing requirements
- Every behavior change or bug fix needs a test. For a bug fix, write a test that fails before the fix.
- Cover edge cases, not just the happy path:
  - empty, `null`/`undefined`, and missing inputs
  - boundaries: 0, 1, max, negative, off-by-one
  - invalid types or malformed data, and error paths (thrown errors, rejected promises)
  - unicode and whitespace in strings, plus large inputs
  - async ordering, repeated calls, and concurrent calls where relevant
- Tests must be deterministic: no real network, time, or randomness without mocking.

## Git
- **Never commit or push automatically.** Leave changes in the working tree for the user to review.
- Only commit, push, create branches, or open PRs when the user explicitly asks.
- Never rewrite history (`reset --hard`, `push --force`, rebase of shared branches).
