---
name: review-guidelines
description: Repository-specific code review rules for this TypeScript/Node project.
---

Focus on changes under `src/`. Comment elsewhere only if the change breaks the build or tests.
Report only these:
- High-severity bugs: wrong results, crashes, data loss, security issues, unhandled promise rejections.
- Fail-closed edge cases: `null`/`undefined`, `NaN`, empty or whitespace strings, empty arrays, and boundaries (0, max, off-by-one). Invalid (not merely missing) input must be rejected, never silently accepted or replaced by a default.
- Breaking API changes: removed or renamed exports, or changed signatures, return types, defaults, or thrown error types of anything exported from `src/`.
- Missing unit tests: behavior changes or bug fixes in `src/` without a `*.test.ts` covering the new path and its edge cases.
Do not comment on style, formatting, naming, or import order. ESLint and tsc enforce those.
Do not report issues that `npm run lint` or `npm run typecheck` already catch.
