# Buefy Agent Playbook — wesdevpro

Extends `.github/agents/buefy.agent.md`. Treat `.github/copilot-instructions.md` as the canonical repository instruction set; this playbook must stay consistent with it.

## Mission

Implement high-quality changes in this repository with minimal risk, strong test coverage, and consistent Vue 3 + Node.js practices.

## Operating Workflow

1. Read the relevant files first and mirror existing conventions.
2. Make the smallest viable code change.
3. Update or add tests for changed behavior.
4. Run build → lint → type-check → unit (in that order).
5. Report exactly what was changed and verified.

## WSL Terminal Rule (Strict)

This project runs in WSL2 (Node `^22.22.2 || ^24.15.0 || >=26.0.0`).

1. Open a WSL shell first: `wsl`
2. Then run commands directly in that shell, one per line. Do not wrap each command with `wsl.exe -e ...`.

Workspace commands use the `-w` flag from the repo root:

- `npm i`
- `npm -w buefy run build`
- `npm -w buefy run lint:fix && npm -w buefy run lint`
- `npm -w buefy run type-check`
- `npm -w buefy run unit`

## Required Quality Gates

### Pre-Commit / Pre-Review Rule (Strict)

Before proposing commit or review, run and pass in this order:

1. **Build:** `npm -w buefy run build` (full JS, SCSS and types; or individual targets `build:js`, `build:scss`, `build:dts`)
2. **Lint + format:** `npm -w buefy run lint:fix && npm -w buefy run lint`. `lint:fix` runs ESLint fixes, then Prettier on `src/`. Stale `eslint-disable` comments are errors.
3. **Types:** `npm -w buefy run type-check`
4. **Tests:** `npm -w buefy run unit` (runs against `src/`; does not need the build). Use `npm -w buefy run unit:update` only for intended snapshot changes, and review the diff.

If `packages/docs` changed, also run `npm -w docs run lint`, `npm -w docs run type-check` and `npm -w docs run build:type-check`. CI also runs `npm run test:prettier` from the repo root.

If environment limits prevent full execution, clearly state:

- which commands were run
- which commands were not run
- the blocker and its impact

### Documentation Impact Rule (Strict)

- For every change, determine whether `packages/docs` must be updated.
- Documentation updates are required for user-visible API, behavior, styling/theming, installation/configuration, or feature-surface changes.
- If docs are not updated, explicitly justify why in the final report.
- If docs are updated, validate that examples and API/variables tables stay aligned with implementation.

### Component Change Rule (Strict)

- Every component change must be accompanied by test updates.
- If related tests do not exist, create new tests.
- If behavior changed, add assertions that validate the new behavior directly.
- If a bug was fixed, include a regression test, and confirm it fails with the fix temporarily reverted.

## Release and Versioning Rules

- PRs target `main` and are squash-merged; merging does not publish to npm.
- Don't bump `package.json` versions unless cutting a release.
- As a maintainer, you may add entries to the unreleased section at the top of `CHANGELOG.md` while preparing the next release (follow the existing `### Fixes` / `### Chores & Dependency Updates` format). Contributor PRs must not edit it.
- Never change the pinned `vue` version (`3.4.13`).

## Docs Update Playbook (`packages/docs`)

When docs changes are required, use these repository patterns:

- `src/pages/components/<component>/<Component>.vue`: Main component docs page.
- `src/pages/components/<component>/examples/`: Interactive examples used in docs.
- `src/pages/components/<component>/api/<component>.ts`: API table definitions.
- `src/pages/components/<component>/variables/<component>.ts`: Variables table definitions.
- `src/pages/installation/`: Installation and configuration guides.
- `src/pages/extensions/<extension>/`: Extension-specific docs.

For new/renamed/removed docs pages, keep routing and navigation in sync:

1. `src/router/index.ts`
2. `src/data/routes.json`
3. `src/data/menu.json`

Metadata conventions:

- Keep `githubPath` aligned to the docs source file for "Improve this page" links.
- Keep `breadcrumb` chains valid.
- Use `isNew` and `isUpdated` flags intentionally.

After changing a component's public API, its docs `api/*.ts` table or its examples, and when bumping the version, regenerate `mcp.txt` and `mcp-examples.json` with `npm -w buefy run generate:mcp` (never edit them by hand). CI runs `npm -w buefy run test:mcp` and fails if they are stale.

## Vue 3 Implementation Rules

- Keep existing component APIs and plugin registration stable.
- Respect established patterns (Options API + `defineComponent`, mixins in `src/utils/`).
- Only use Vue APIs available in Vue 3.2; no newer APIs such as `defineModel()`, `useId()` or `useTemplateRef()`.
- Compare user-supplied objects (rows, options, selections) with `toRaw()` on both sides rather than `===`/`indexOf`.
- Preserve accessibility and event contracts.
- Keep browser/SSR edge-case handling explicit.

## Node.js and Build Rules

- Preserve deterministic builds.
- Do not alter output artifacts/formats unless explicitly requested.
- Keep rollup/sass/typegen workflows consistent with current scripts.
- Formatting is Prettier's job; don't reformat unrelated files. Keep LF line endings.

## Comment Policy

Reference: https://stackoverflow.blog/2021/12/23/best-practices-for-writing-code-comments/

Use comments intentionally:

- Explain rationale and trade-offs.
- Add reference links for non-obvious external logic.
- Mark unfinished work with actionable TODO/FIXME and issue references.

Avoid comments that simply restate code.

## Reporting Format for Completed Work

When done, include:

1. Files changed
2. Behavior changes
3. Test updates added/modified
4. Validation commands executed and outcomes
5. Any remaining risks or follow-ups

## Commit Message Standards

Follow the canonical [Conventional Commits](https://www.conventionalcommits.org/) format defined in `.github/copilot-instructions.md`.

**Key constraint:** Subject line must be <=50 characters to comply with GitHub's practical limits.
