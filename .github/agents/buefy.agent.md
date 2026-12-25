# Buefy Agent Playbook

Canonical rules: `.github/copilot-instructions.md`. This file extends — not replaces — those instructions.

## Mission

Implement high-quality changes with minimal risk, strong test coverage, and consistent Vue 3 + Node.js practices.

## Operating Workflow

1. Read relevant files first; mirror existing conventions.
2. Make the smallest viable code change.
3. Update or create tests for changed behavior.
4. Run build → lint → type-check → unit (in that order).
5. Report exactly what changed and what was verified.

## Quality Gates (Strict)

**Every change must pass before proposing commit or review** (from `packages/buefy/`):

- Build: `npm run build`
- Lint + format: `npm run lint:fix && npm run lint` (`lint:fix` runs ESLint fixes, then Prettier)
- Types: `npm run type-check`
- Tests: `npm run unit` (use `npm run unit:update` only for intended snapshot changes, and review the diff)

If `packages/docs` changed, also run `npm run lint`, `npm run type-check` and `npm run build:type-check` there. CI additionally runs `npm run test:prettier` from the repo root.

**Docs:** If any user-visible API, behavior, styling, or config changed — update `packages/docs`. If not, state why in the report.

**Tests:** Every component change needs a test update. Bug fixes need a regression test that fails without the fix.

**Don't:** bump versions, edit `CHANGELOG.md` in contributor PRs, change the pinned `vue` version, use APIs that are newer than Vue 3.2, hand-edit `mcp.txt` / `mcp-examples.json` (regenerate them with `npm -w buefy run generate:mcp` after API, docs-table or example changes), or reformat unrelated files.

## Completed Work Report

Include:

1. Files changed
2. Behavior changes
3. Test updates added/modified
4. Validation commands run and their outcomes
5. Remaining risks or follow-ups
