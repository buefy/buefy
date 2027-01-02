> Thanks for contributing!

# Use of AI

We're fine with contributors using AI tools (Copilot, ChatGPT, Claude, etc.) to help write code, draft issues, or debug problems — used well, they lower the barrier to contributing. In return, we ask for honesty and accountability, in line with what most other open source projects now expect:

- **Disclose it.** If AI materially helped produce a PR's code or an issue's content, say so — check the corresponding box in the issue/PR template. This isn't about shaming AI use, it just helps maintainers calibrate how closely to review.
- **You are responsible for it.** Submitting a contribution means you've read, understood, and verified it yourself. "The AI wrote it" is not an excuse for bugs, style violations, made-up APIs, or failing tests. Review AI output as critically as you would a stranger's patch.
- **No fabricated or unverified bug reports.** Don't file issues describing behavior you haven't actually reproduced. Hallucinated stack traces, invented reproduction steps, or "plausible sounding" bugs waste maintainer time and will be closed.
- **No unreviewed bulk/"slop" PRs.** Large AI-generated changes that weren't meaningfully reviewed by a human, or that exist mainly to pad a contribution history, will be closed without much discussion.
- **Respect licensing.** Only submit AI-generated code you have the right to contribute under Buefy's license — don't paste in output you know reproduces copyrighted/licensed source without permission.
- **Everything else still applies.** AI-assisted contributions go through the same bar as any other: tests must pass, lint must be clean, and the guidelines below still hold.

# Raising an Issue

- Make sure the issue hasn't been raised yet
- Include **screenshots** or animated GIFs in your issue whenever needed (if visual issue)

# Submitting a Pull Request

- **Submit your PR against the `main` branch**
- Merging a PR does **not** publish to npm. Maintainers cut releases separately (see [Releasing](#releasing-maintainers))
- **DO NOT** bump package versions or edit `CHANGELOG.md`. Maintainers handle both (see [Releasing](#releasing-maintainers)). Maintainer PRs may add entries to the unreleased section at the top of `CHANGELOG.md` while preparing the next release
- **DO NOT** change the `vue` version. It is pinned to exactly `3.4.13` on purpose, as the lowest Vue version Buefy is built against. Apps can use Vue 3.2 or later, so library code must not use newer APIs (for example `defineModel()`, `useId()` or `useTemplateRef()`)
- Include **screenshots** or animated GIFs in your pull request whenever needed (if visual changes)
- It's OK to have multiple small commits as you work on the PR - we will let GitHub automatically squash it before merging
- Make sure the library builds (`npm run build` in `packages/buefy`)
- If you changed a component's docs API table (`packages/docs/src/pages/components/*/api/*.ts`) or its examples, regenerate `mcp.txt` and `mcp-examples.json` with `npm run generate:mcp` in `packages/buefy`; CI fails if they are out of date
- If the build changes the files in `packages/buefy/etc`, commit them. They list the public types, so their diff shows what your change means for apps; CI fails if they are out of date
- Make sure lint and the unit tests pass by running `npm test` (lint, then unit tests) in `packages/buefy`. If a snapshot change is intended, run `npm run unit:update` and review the updated `__snapshots__` files before committing
- For bug fixes, add a regression test that fails without the fix and passes with it
- Make sure types check by running `npm run type-check` both in the library and documentation
- Make sure your code is linted and formatted by running `npm run lint:fix` both in the library and documentation (ESLint fixes, then Prettier). CI also checks formatting for the whole repo with `npm run test:prettier` from the root
- If your change is visible to users (props, events, slots, defaults, CSS variables, behavior), update the documentation in `packages/docs` too
- **DO NOT** commit the `lib` and `dist` folder, use it only for testing on your end
- If adding new feature:
    - Provide convincing reason to add this feature. Ideally you should open a suggestion issue first and have it greenlighted before working on it
- If adding a new component, go through the checklist in [A new component](NEW_COMPONENT.md)

## Principles

### 1. Desktop and Mobile support

It has to work, **and** have great UX on both platforms.

### 2. Lightweight and simple

- Keep it simple.
- Performance is UX, keep it lightweight.
- Avoid HTML-only components, if it doesn't need JavaScript, then it doesn't need Vue (with a few exceptions).

### 3. Keep Bulma design

Buefy is based on Bulma, let's keep its design.

### 4. Transitions / Animations GPU-based only

The only properties that uses hardware acceleration are:

- transform
- opacity
- filter

These are two great articles about it: https://medium.com/outsystems-experts/how-to-achieve-60-fps-animations-with-css3-db7b98610108 and https://www.sitepoint.com/introduction-to-hardware-acceleration-css-animations/.

And here is one about the FLIP technique (which `<transition-group>` uses internally): https://aerotwist.com/blog/flip-your-animations/.

## Buefy Javascript styleguide

- Code quality is checked by [ESLint](https://eslint.org) (`eslint.config.mjs`) and formatting is handled by [Prettier](https://prettier.io) (`prettier.config.mjs`: single quotes, no semicolons, trailing commas, 100-character lines, 4-space indentation). Don't format by hand. Run `npm run lint:fix`.
- Keep `eslint-disable` comments as narrow as possible. A disable comment that no longer suppresses anything is reported as an error, so remove it.
- Components use `defineComponent()` with the Options API, and share behavior through the mixins in `packages/buefy/src/utils/`.
- Comments explain why the code is the way it is, not what it does. See [Code comments](CODE_COMMENTS.md).

## Buefy Sass styleguide

- **Always on a separated file** in `/src/scss/components`
- **Use .scss extension**
- **Use kebab-case**
- Use only **classes**
- Use only **double quotes** `"` (Prettier enforces this for `.scss` files)
- Use only **rem** or **em** for `padding`, `margin` and `font-size`
- **No trailing space** and end files with a **new line** (both handled by Prettier)
- Order the CSS rule by:
    - direct styles
    - nested tags
    - pseudo-classes
    - modifiers
    - responsive styles

Sass example:

```scss
.element {
    // Direct styles
    @extend .something;
    @include mixin;
    property: value;
    // Nested tags
    span {
        // ...
    }
    .child {
        // ...
    }
    // Pseudo-classes
    &:before {
        // ...
    }
    // Modifiers
    &.is-active {
        // ...
    }
    &.has-icon {
        // ...
    }
    // Responsive styles
    @include mobile {
        // ...
    }
    @include tablet {
        // ...
    }
}
```

# Development Setup

You need [Node.js](https://nodejs.org/) **version 22.22.2+, 24.15.0+ or 26+** (`^22.22.2 || ^24.15.0 || >=26.0.0`, see `engines` in the root `package.json`).

Node 20 and older are not supported: Node 20 reached end-of-life in April 2026, and the current build tooling (ESLint 10, npm-run-all2 9) requires Node 22.22.2+ or 24.15.0+ (Node 25 is not supported).

After cloning the repo, run:

```bash
npm install
```

The repository uses LF line endings (enforced by `.gitattributes`). If your editor saves files with CRLF, the Prettier check fails, so configure it to keep LF.

From the repository root you can lint and format everything at once:

```bash
npm run lint       # ESLint fixes + Prettier formatting for the whole repo
npm run test:lint  # check only (ESLint + Prettier), as CI does
```

## Buefy core library

The core source files of Buefy are in the [`packages/buefy`](../packages/buefy/) folder.

```bash
cd packages/buefy
```

### Checking types

```bash
npm run type-check
```

### Running unit tests

```bash
npm run unit
```

`npm test` runs lint first, then the unit tests. Snapshots are never updated automatically. If a snapshot change is intended, run `npm run unit:update` and review the changed `__snapshots__` files.

### Running browser tests

```bash
npm run test:browser
```

These tests check layout, focus and real key presses in the Chrome that is installed on your computer. CI also runs them in Firefox and WebKit, the engine of Safari. To do the same, download these browsers once, and choose one with `TEST_BROWSER`:

```bash
npx playwright install firefox webkit
TEST_BROWSER=firefox npm run test:browser
TEST_BROWSER=webkit npm run test:browser
```

In PowerShell, set the variable first with `$env:TEST_BROWSER = 'firefox'`. WebKit doesn't start on every Linux distribution. If it doesn't on yours, let CI test it.

If a test can't pass in one browser, skip it only there. Name the reason, and link to an issue if it is a bug in Buefy:

```ts
import { server } from 'vitest/browser'

// Firefox: <reason>, see #1234
it.skipIf(server.browser === 'firefox')('does something', async () => {})
```

### Running the tests with a CSS adapter

`TEST_ADAPTER` runs the same unit and browser tests with an adapter of `packages/buefy/test-adapters/adapters.ts`:

```bash
TEST_ADAPTER=plain npm run unit
TEST_ADAPTER=plain npm run test:browser
```

Find what Buefy renders by its part, so that a test works with and without an adapter: `part('dropdown.item', 'selected')` instead of `.dropdown-item.is-active`. If a test can't pass with an adapter, add it to `test-adapters/overrides.ts` with the reason.

### Measuring Table and Tree with a lot of data

```bash
npm run measure
```

This prints how long Table and Tree need with up to 5000 rows and 3000 nodes, and how many of them render again after a click. Run it before and after a change to either component. It takes about two minutes and uses the same browser as the browser tests. The times depend on your computer, so compare only your own. The counts are the same everywhere. `npm run measure -- table` and `npm run measure -- tree` run only a part.

### Checking the code style and formatting

```bash
npm run lint
```

You can apply the automatic ESLint fixes and Prettier formatting by running:

```bash
npm run lint:fix
```

### Bundling the library

```bash
npm run build
```

You can find the bundled files in the `dist` folder.

## Buefy documentation

The source files of the Buefy documentation are in the [`packages/docs`](../packages/docs/) folder.

```bash
cd packages/docs
```

### Starting a development server

```bash
npm run dev
```

The documentation will be served at <https://localhost:5173/>.

### Checking types

```bash
npm run type-check
```

### Checking the code style and formatting

```bash
npm run lint
```

You can apply the automatic ESLint fixes and Prettier formatting by running:

```bash
npm run lint:fix
```

### Bundling the documentation

Prerequisite: [Bundling the library](#bundling-the-library)

```bash
npm run build
```

You can preview the production build by running:

```bash
npm run preview
```

As some type errors may be detected only in the production build, you should also perform type checking for the production build:

```bash
npm run build:type-check
```

# Releasing (maintainers)

Contributors don't need to do anything here. The overall flow is:

1. A PR is merged into `main`.
2. Every push to `main` automatically publishes a development build to GitHub Packages as `@buefy/buefy` (version `<version>-<commit sha>`) for evaluation ([`publish_dev_to_gpr.yml`](workflows/publish_dev_to_gpr.yml)). This is not a release.
3. When ready, a maintainer cuts a release (steps below), which publishes the package to npm.

Publishing to npm happens automatically via the `Publish buefy to NPM` GitHub Actions workflow ([`.github/workflows/npm_deploy.yml`](workflows/npm_deploy.yml)), which runs when a **GitHub Release is published from the `main` branch**. Pushing commits or tags on their own does not trigger a publish. Maintainers can also run the workflow manually via `workflow_dispatch`.

To cut a release:

1. Bump the `version` field in the root `package.json`, `packages/buefy/package.json`, and `packages/docs/package.json` to the same value.
2. Regenerate `mcp.txt` and `mcp-examples.json` with `npm -w buefy run generate:mcp` and commit them with the version bump. Both files carry the version, so CI (`npm -w buefy run test:mcp`) fails until it is regenerated.
3. Finalize the entry for this version in [`CHANGELOG.md`](../CHANGELOG.md). Maintainers may already have added it in earlier PRs. Make sure the heading and compare link match the new version, and that it covers everything merged since the last release.
4. Set the labels of the docs menu in `packages/docs/src/data/routes.json`: `newIn` for pages that this minor release adds, and `updatedIn` for components with changes that their users should know about. They disappear by themselves in later releases.
5. Merge these changes into `main`.
6. On GitHub, [draft a new Release](https://github.com/buefy/buefy/releases/new) targeting `main`, tagged `vX.Y.Z` to match the bumped version, and publish it.

The workflow picks the npm tag from the version:

| Version                          | npm tag                                           |
| -------------------------------- | ------------------------------------------------- |
| Full release, such as `3.2.0`    | `latest`                                          |
| Prerelease, such as `3.2.0-rc.0` | Named after the prerelease (`rc`); never `latest` |

If a run fails, fix the cause and re-run it. It skips a version that is already on npm.

Publishing to npm uses [Trusted Publishing](https://docs.npmjs.com/trusted-publishers) (OIDC) — there is no long-lived `NPM_TOKEN` secret to manage. The `buefy` package's Trusted Publisher configuration on npmjs.com must reference this repository and the `npm_deploy.yml` workflow for publishes to succeed. It must also have **Allow npm dist-tag** turned on, or marking a release as stable fails.

## Docs of each release

buefy.org shows the stable release at `/`, every minor under `/v3.3/` and so on, and `main` under `/next/`. Stable is what npm's `stable` tag points at. Publishing a release is all it takes:

1. Publishing the GitHub Release starts [`docs_archive.yml`](workflows/docs_archive.yml). It builds the docs of the tag and attaches `docs-root.tar.gz` and `docs-v<minor>.tar.gz` to the release. A prerelease is skipped, because `/next/` already shows it.
2. The workflow then asks Netlify for a build. That build puts the newest packed patch of every minor in its folder, and the minor that is stable at the root too.

Things to know:

- **Docs fixes** merged into `main` show under `/next/` at once, and at `/` when a release that has them becomes stable. To publish a fix for a release without releasing, put it on a branch whose `package.json` still has that version, and repack: `gh workflow run docs_archive.yml --repo buefy/buefy -f tag=v3.4.0 -f ref=my-branch`. Without `ref` it packs the tag again.
- **A patch of an older minor**, such as 3.3.4 after 3.4.0, replaces the docs of 3.3 only: under `/v3.3/`, and at the root while 3.3 is stable.
- **The docs of `main`** are always in the menu with the label `next`, and open `/next/`. A release candidate shows its own version. Otherwise they go by the next minor, such as `3.5.0-dev`. That is only a name in the menu, and nothing is published under it.
- **If the workflow fails**, the site keeps the previous docs of that minor. Run it again for the tag. While a release has only one of its two files the site's build fails on purpose, and Netlify keeps the last good deploy online.
- **The files are replaced in place.** Do not turn on GitHub's immutable releases for this repository: the files are attached after the release is published, and repacking replaces them.
- **Supporters** are not frozen. Every build of the site publishes the current list at the root, and the pages of every version read it there.
- Old docs read `/versions.json` from the root. Fields may be added to it, never renamed or removed.

Netlify needs one setting: the build command `npm run build:netlify`, run in `packages/docs`, which writes the site to `packages/docs/dist`. Netlify reads its publish folder from the base folder, so with the base `packages/docs` it is `dist`. The build needs a Node version from `engines` in the root `package.json`. It builds the library, then the whole site in production and the plain docs for pull request previews.

### Rolling it out the first time

Do these in order. Until the last step the site stays as it is.

1. Merge the pull request that adds the version menu.
2. When 3.4.0 is published, its docs are packed by the workflow. If it was published before step 1, pack it by hand from `main` while `main` still has version `3.4.0`: `gh workflow run docs_archive.yml --repo buefy/buefy -f tag=v3.4.0 -f ref=main`. The tag itself doesn't have the version menu, so it can't be packed without `ref`.
3. Attach the docs of 3.1, 3.2 and 3.3, which were built once with the version menu added, to the releases `v3.1.1`, `v3.2.0` and `v3.3.3`. Upload one file per call, as the workflow does, so that a release never has neither file while one is being replaced: `gh release upload v3.3.3 docs-root.tar.gz --repo buefy/buefy`, then `gh release upload v3.3.3 docs-v3.3.tar.gz --repo buefy/buefy`, and the same for the other two.
4. Move `stable` to 3.3.3 or later (see below). The docs of 3.1 and 3.2 have no file per page, so they work in their folder but not at `/`, and the build stops if `stable` points at them.
5. Change Netlify's build command to `npm run build:netlify`.

## Marking a release as stable

`latest` is the newest release. `stable` is the newest release that has proven itself in real apps, for people who prefer to wait (`npm install buefy@stable`). Publishing never moves `stable`.

To move it, run the `Publish buefy to NPM` workflow by hand and enter the version, or use the command line:

```bash
gh workflow run npm_deploy.yml --repo buefy/buefy -f stable=3.2.0
```

The same command with an older version moves `stable` back.

The front page of buefy.org shows the docs of the stable release, so the workflow also asks Netlify for a build. The release needs its docs first, see [Docs of each release](#docs-of-each-release): while `stable` points at a release without them, every build of the site fails and the last good one stays online.
