# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository Overview

Buefy is a Vue 3 UI component library built on [Bulma CSS](https://bulma.io/documentation/). It is organized as an npm workspaces monorepo:

- `packages/buefy/` — the component library
- `packages/docs/` — the Vite-based docs/demo site

## Commands

All library commands run from `packages/buefy/`. All docs commands run from `packages/docs/`. From the repo root, use workspaces instead: `npm -w buefy run <script>` / `npm -w docs run <script>`. Node `^22.22.2 || ^24.15.0 || >=26.0.0` (see root `engines`).

### Required order before committing

Tests and type-check run against `src/` and don't need `dist/`. Still run the build, because it catches failures in the rollup, Sass and declaration-file steps that the other checks miss:

1. `npm run build` (from `packages/buefy/`)
2. `npm run lint:fix && npm run lint` (`lint:fix` also formats `src/` and `test-browser/` with Prettier; CI checks the whole repo with `npm run test:prettier` from the root. `npm run lint` in the root is different: it changes files)
3. `npm run type-check` (CI runs it for both packages, so a failure here fails the PR)
4. `npm run unit`

CI also runs `test:package` and `test:browser`. [packages/buefy/CLAUDE.md](packages/buefy/CLAUDE.md) says when to run them yourself.

### Running tests (Vitest, jsdom)

- Single component: `npm run unit -- src/components/<name>/`
- Single test by name: `npm run unit -- src/components/<name>/ -t "<test name>"`
- Update snapshots on purpose: `npm run unit:update`
- Coverage and JUnit reports (`coverage/`): `npm run coverage`. CI uploads coverage, test results and bundle stats (from `rollup.config.mjs`, only when `CODECOV_TOKEN` is set) to Codecov; its statuses are informational and never fail a PR.
- Lint and unit tests together: `npm test`

### Docs site

- `npm run dev` (in `packages/docs/`) serves at localhost:5173 against library **source**, so you don't need to rebuild.
- `npm run build` needs the library built first. So does `npm run build:type-check`, which is part of it: it checks against the built types of the library, and finds errors that `type-check` misses.
- If you changed `packages/docs`, run `npm run lint`, `npm run type-check`, `npm run build:type-check` and `npm run unit` there too.

### Generated files

- `mcp.txt` and `mcp-examples.json` (repo root) are generated from the docs `api/*.ts` tables and example pages by `npm run generate:mcp` (in `packages/buefy/`). Don't edit them by hand. Regenerate them after changing a component's public API or examples and when bumping the version; CI runs `npm -w buefy run test:mcp` to check it is current.
- `dist/` and `temp-dts/` are build output. Never commit them.
- `SKILL.md` (repo root) teaches AI agents to use Buefy in apps. It is written by hand, and `packages/buefy/src/skill.spec.ts` runs its examples that open components from code. Update it when a change makes it wrong.

## PR rules

- PRs target `main` and are squash-merged. Merging doesn't publish to npm, only a development build to GitHub Packages and the docs under buefy.org/next/. Releases are cut separately by maintainers, who also move npm's `stable` tag by hand. That changes the front page of buefy.org too. How to do both is in [CONTRIBUTING.md](.github/CONTRIBUTING.md#releasing-maintainers).
- Fill in `.github/PULL_REQUEST_TEMPLATE.md` for every PR, and check its AI Disclosure box when AI wrote any of the code. Don't file issues for behavior you haven't reproduced.
- Contributors: don't bump versions in any `package.json` and don't edit `CHANGELOG.md`. Maintainers handle both. Maintainer PRs may add entries to the unreleased section at the top of `CHANGELOG.md` while preparing the next release, so don't flag those.
- Don't change the `vue` version. It's pinned to exactly `3.4.13` as the lowest Vue version Buefy is built against. Apps can use Vue 3.2 or later, so don't use newer APIs (e.g. `defineModel()`, `useId()`, `useTemplateRef()`) in library code. CI also runs the unit tests with the last 3.2 and 3.3 and the newest 3.x.
- Comments follow `.github/CODE_COMMENTS.md`: explain why, not what, and use `/** … */` above declarations.
- Formatting is Prettier's job (`prettier.config.mjs`). Don't hand-format or reformat unrelated files. `npm run lint:fix` applies it. A stale `eslint-disable` comment is a lint error.

Architecture, component conventions, and testing conventions for the library live in [packages/buefy/CLAUDE.md](packages/buefy/CLAUDE.md). Docs app structure lives in [packages/docs/CLAUDE.md](packages/docs/CLAUDE.md).

## Docs update requirement

Update `packages/docs` whenever a change is user-visible: props, events, slots, defaults, emitted values, CSS variables, new/removed/deprecated features, or install/config changes.

## Commit messages

Follow [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <subject>
```

- Types: `fix`, `feat`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`
- Scope: component or module name (e.g., `checkbox`, `button`)
- Subject: imperative mood, no capital first letter, no trailing period, max 50 characters
- Footer: `Fixes #4251` or `Related to #1234`

Examples:

- `fix(checkbox): generate checkmark SVG with concrete colors (#4251)`
- `feat(dialog): add promise-based API for async workflows`
