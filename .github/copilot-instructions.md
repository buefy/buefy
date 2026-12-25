# Copilot Instructions

Monorepo: `packages/buefy` (library) · `packages/docs` (Vite docs site). Stack: Vue 3 (pinned to `3.4.13`), TypeScript 6, Bulma CSS, ESLint 10 + Prettier, Vitest. Node `^22.22.2 || ^24.15.0 || >=26.0.0`.

## Core Principles

- Preserve public API behavior unless a breaking change is explicitly requested.
- Make the smallest viable change; follow existing patterns before introducing new ones.
- Keep SSR/browser/mobile compatibility checks explicit when touching platform-specific code.

## Build → Lint → Test (Required Order)

Run from `packages/buefy/` before any commit or review:

1. `npm run build` — full build (JS, SCSS, types); catches bundling, Sass, and declaration errors (tests and type-check run against `src/` and don't need `dist/`)
2. `npm run lint:fix && npm run lint` — `lint:fix` applies ESLint fixes and Prettier formatting to `src/`
3. `npm run type-check` — CI enforces this for both `packages/buefy` and `packages/docs`
4. `npm run unit` — or `npm run unit -- src/components/<name>/` for a focused run. Use `npm run unit:update` only when a snapshot change is intended, and review the snapshot diff

If `packages/docs` changed, also run `npm run lint`, `npm run type-check` and `npm run build:type-check` there. CI also runs `npm run test:prettier` from the repo root.

If full execution is blocked, report which steps were skipped and why.

## PR Rules

- PRs target `main` and are squash-merged; merging does not publish to npm.
- Contributors must not bump `package.json` versions or edit `CHANGELOG.md`; maintainers handle both. Maintainer PRs may add entries to the unreleased section at the top of `CHANGELOG.md` while preparing the next release, so don't flag those.
- Do not change the `vue` version (pinned to `3.4.13`, the version Buefy is built with; apps can use 3.2 or later).
- `mcp.txt` and `mcp-examples.json` are generated (`npm run generate:mcp` in `packages/buefy`); never edit them by hand. Regenerate them after changing a component's public API, its docs `api/*.ts` table or its examples, and when bumping the version; CI (`npm -w buefy run test:mcp`) fails if they are stale.

## Component Conventions

- `defineComponent()` + Options API (not Composition API).
- Only Vue APIs available in Vue 3.2; no newer APIs such as `defineModel()`, `useId()` or `useTemplateRef()`.
- Shared behavior via mixins in `src/utils/` (`CheckRadioMixin`, `FormElementMixin`, etc.).
- Compare user-supplied objects (rows, options, selections) with `toRaw()` on both sides, not `===`/`indexOf`: props may be raw while component state holds reactive proxies.
- Exports use `B` prefix: `export { Button as BButton }`.
- SCSS lives in `src/scss/components/_componentname.scss` — not colocated.
- Each component folder: `Component.vue`, `Component.spec.ts`, `__snapshots__/`, `index.ts`.

## Test Requirements

- Update or create tests for every component change.
- Bug fixes require a regression test that fails before the fix and passes after.
- Use `shallowMount`; include snapshot tests for rendered HTML.

## Docs Updates (`packages/docs`)

Update docs for any user-visible change: props, events, slots, defaults, CSS variables, behavior, or install/config changes. If no update is needed, state why explicitly.

Per-component docs structure:

- `src/pages/components/<component>/<Component>.vue` — docs page
- `src/pages/components/<component>/examples/` — runnable snippets
- `src/pages/components/<component>/api/<component>.ts` — API table
- `src/pages/components/<component>/variables/<component>.ts` — CSS vars table

When adding/renaming/removing a docs page, update all three navigation sources together:

1. `src/router/index.ts`
2. `src/data/routes.json` (title, breadcrumbs, `githubPath`, flags)
3. `src/data/menu.json`

## Typing and Safety

- Avoid new `any` types without justification.
- `@ts-expect-error` requires a short inline reason; link to an issue when possible.
- Keep `eslint-disable` scoped as narrowly as possible; stale disable comments are lint errors (`reportUnusedDisableDirectives`), so remove them.

## Comments

Follow [Code comments](CODE_COMMENTS.md): explain _why_, not _what_, and use `/** … */` above declarations. Don't turn a `/* … */` comment with `@internal` into `/** … */`, because that removes the declaration from the published types. Use `TODO(#issue)` / `FIXME(#issue)` for incomplete work. Remove stale comments.

## Change Hygiene

- Touch only files relevant to the task; do not reformat unrelated code.
- Formatting comes from Prettier (`prettier.config.mjs`: single quotes, no semicolons, trailing commas, 100 columns; double quotes in `.scss`) — run `npm run lint:fix` instead of formatting by hand. Keep LF line endings.

## Commit Messages

[Conventional Commits](https://www.conventionalcommits.org/) — subject line ≤ 50 chars, imperative mood, no trailing period.

```
<type>(<scope>): <subject>

<body — what and why, not how>

<footer — Fixes #N or Related to #N>
```

Types: `fix` `feat` `docs` `style` `refactor` `perf` `test` `build` `ci` `chore`

Examples:

- `fix(checkbox): generate checkmark SVG with concrete colors`
- `feat(dialog): add promise-based API for async workflows`

## References

- Bulma CSS: https://bulma.io/documentation/
- Conventional Commits: https://www.conventionalcommits.org/
