# packages/docs

## Docs app structure (`src/`)

Component documentation follows a fixed module pattern:

```
src/pages/components/<component>/
├── Component.vue          # Doc page, imports examples + API data
├── examples/              # Runnable code snippets shown inline
├── api/<component>.ts     # Props/events/slots/methods table data
└── variables/<component>.ts  # CSS variables table data
```

When adding or renaming a docs page, update all three navigation sources together:

1. `src/router/index.ts` — route definition
2. `src/data/routes.json` — page metadata (title, breadcrumbs, `githubPath`, `isNew`/`isUpdated` flags)
3. `src/data/menu.json` — sidebar placement

For a renamed page, also add a 301 redirect from the old path to `netlify.toml`.

The build writes one HTML file per entry of `routes.json`, with its title, description and canonical link, and `sitemap.xml` (`src/router/pagesPlugin.ts`). A page missing from `routes.json` returns 404 in production.

The docs dev server uses a custom Vite plugin (`link-buefy-src`) that redirects `import 'buefy'` to `packages/buefy/src/index.ts`, so the library does not need to be rebuilt while editing docs.

## Docs of several versions

buefy.org serves the stable release (npm's `stable` tag) at `/`, every minor since 3.1 under `/v3.3/` and so on, and `main` under `/next/`. The docs of a release are built once, by [`docs_archive.yml`](../../.github/workflows/docs_archive.yml) when the release is published, and attached to its GitHub release as `docs-root.tar.gz` and `docs-v<minor>.tar.gz`. Netlify's production build (`npm run build:netlify`) builds `main` for `/next/` and unpacks those files around it; previews of pull requests get the plain docs at the root. How to release, repack and roll out is in [CONTRIBUTING.md](../../.github/CONTRIBUTING.md#docs-of-each-release).

- A docs change on `main` shows under `/next/` at once, and at `/` when a release that has it becomes stable. Search engines list only `/`, so they don't find a page that no stable release has yet.
- The menu of versions (`VersionMenu.vue`) is at the top of the sidebar on desktop and in the opened navbar on phones. Pages without a sidebar, such as the home page, have the banner only (`VersionBanner.vue`). To stay short, it lists the release candidate (labeled `next`), the latest and the stable release and the version being read. The other minors are under "Other versions".
- The site has no hand-kept list of versions. `src/site/assemble.ts` decides what goes where and has the tests; `scripts/assemble-site.mjs` does the downloading and copying. Node runs `assemble.ts` without a build, so it can't use enums or the `@/` alias.
- To build the whole site on your machine, build the library and run `npm run build:site`. It downloads the docs of the releases from GitHub and writes to `dist`.
- The docs can be served from a folder. Use `router-link` or `import.meta.env.BASE_URL` for links and files of the site itself; a path that starts with `/` points at the stable release.
- Docs that were frozen long ago read `/versions.json` (the version menu) and `/supporters.live.json` (the supporters) from the root when a page loads. Only add fields to them. Renaming or removing one breaks the menu of every older version.
- `netlify.toml` of `main` applies to the whole site. Its 301 redirects for renamed pages are repeated under `/next/` and, for releases packed since 3.4, under their folder.
