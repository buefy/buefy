# packages/buefy

## How the library fits together

- `src/index.ts` is the entry point. Its default export is the full `Buefy` plugin, which keeps the options for that app (`src/utils/BuefyOptions.ts`, also a plugin of its own) and then `Vue.use()`s every plugin listed in `src/components/index.ts`. It also re-exports every component, the programmatic APIs, and the helpers.
- **A new component must be added to `src/components/index.ts`** (import and `export *`). If you skip this, it won't be in the full bundle or the named exports.
- Programmatic components (dialog, loading, modal, notification, snackbar, toast, and config) expose both `XProgrammatic` and a `useX()` composable from their `index.ts`. They're registered through `registerComponentProgrammatic` in `src/utils/plugins.ts`. Look at an existing one before you add one.
- Options belong to an app (`src/utils/appConfig.ts`). The `default` of a prop reads them with `currentConfig().defaultXxx`, always in a function. The `default` of a `type: Function` prop is the value itself: make it with `withConfig()`, and call the prop as a method (`this.dateFormatter(date, this)`). Code that runs later uses `getConfig(this.$.appContext)`. A new configurable default needs a new field in `BuefyConfig`.
- A new text, also an `aria-label`, needs a key in `BuefyTexts` (`src/utils/texts.ts`). Read it with `textsOf()`, in the `default` of a prop or in a computed property named `buefyTexts`.
- Build (`npm run build`): rollup does JS (normal and `MINIFY`), sass produces three CSS variants from `src/scss/buefy.scss` and `src/scss/versions/*`, and the types come from `vue-tsc`, then `api-extractor`, then `build/augment-dts.mjs`.
- `etc/buefy.api.md` lists every public type, except `$buefy`, which is in `etc/vue-augmentation.d.ts`. `npm run build` updates both, and CI fails if they are out of date. Commit them with your change, and read the diff: a removed or changed line can break apps, which 3.x doesn't allow. Don't edit them by hand.
- `@components` / `@utils` path aliases are available in tests (`vitest.config.mts`).
- `npm run test:package` (after `npm run build`) packs the library, installs it in a copy of `test-package/` outside the workspace, and uses it with Vite, webpack, Node, Sass and TypeScript. Run it after changing entry points, `package.json` or the build. A `todo` test shows a known bug and doesn't fail; remove the `todo` with the fix.
- `npm run test:browser` runs `test-browser/` in the installed Chrome. Set `BROWSER_PATH` to use another Chromium, or `TEST_BROWSER` to `firefox` or `webkit` after `npx playwright install firefox webkit`. CI runs all three. Add a test there for what jsdom can't check: layout, focus, scrolling, and real key presses and clicks. Everything else belongs in the unit tests, which are faster.
- `test-browser/axe.spec.ts` checks every exported component for accessibility problems. It lists the known ones. Remove one from the list with its fix, and don't add new ones.
- `src/server-render.spec.ts` renders every exported component on a server, twice. Add a template for each new component to `test-browser/templates.ts`. Don't use `window`, `document`, counters or random values while rendering.
- `test-browser/hydration.spec.ts` lets the browser take over that HTML. It fails when the browser would render something else, also for `aria-*`, `role` and `data-*` attributes, which Vue does not compare.
- A new component also needs its plugin in the export list and the `allComponents` array of `src/components/index.ts`, a `BXxxProps` type in `src/components/props.ts`, and its SCSS file, if it has one, in `src/scss/buefy.scss`.

## Component structure

Each component lives in its own folder under `src/components/`:

```
src/components/button/
├── Button.vue           # Main component (Options API + defineComponent)
├── Button.spec.ts       # Unit tests — colocated with component
├── __snapshots__/
└── index.ts             # Plugin registration + named exports
```

Related variants (e.g., `CheckboxButton.vue`) share the same folder as their primary component.

SCSS is **not** colocated — it lives in `src/scss/components/_componentname.scss`.

## Component implementation conventions

- Use `defineComponent()` with Options API (not Composition API).
- Import shared behavior from mixins in `src/utils/` (e.g., `CheckRadioMixin`, `FormElementMixin`).
- Export with the `B` prefix: `export { Button as BButton }`.
- When matching objects users pass in (rows, options, selections), compare with `toRaw()` on both sides, not `===` or `indexOf`. Props can arrive as raw objects while copies in component state are reactive proxies (see `BTable` `isRowSelected` / `pressedArrow`).
- A component that relies on `@event` listeners falling through `$attrs` needs `compatConfig: { INSTANCE_LISTENERS: false }`, or `@vue/compat` strips them. Don't declare a native event in `emits` unless the component emits it: declaring it stops the fallthrough.
- Components that wrap a native input use `CompatFallthroughMixin`: `rootAttrs` (`class`, `style`, `id`) go on the root and `fallthroughAttrs` on the input. `compatFallthrough: false` sends everything to the input.

Plugin registration pattern (`index.ts`):

```typescript
import type { App } from 'vue'
import Button from './Button.vue'
import { registerComponent } from '../../utils/plugins'

const Plugin = {
    install(Vue: App) {
        registerComponent(Vue, Button)
    },
}

export default Plugin
export { Button as BButton }
```

## Shared utilities (`src/utils/`)

| File                                               | Purpose                                                                    |
| -------------------------------------------------- | -------------------------------------------------------------------------- |
| `CheckRadioMixin.ts`                               | Shared checkbox/radio behavior                                             |
| `FormElementMixin.ts`                              | Shared form input behavior                                                 |
| `MessageMixin.ts` / `NoticeMixin.ts`               | Alert/notification base                                                    |
| `TabbedMixin.ts` / `TabbedChildMixin.ts`           | Tab container behavior                                                     |
| `ProviderParentMixin.ts` / `InjectedChildMixin.ts` | Parent-child injection                                                     |
| `unmountGuard.ts`                                  | Skip `mounted()` setup after `beforeUnmount()` (same-flush unmount, #4402) |
| `scrollLock.ts`                                    | Page scroll lock shared by overlays, reference counted (#4407)             |
| `openOverlays.ts`                                  | Order of the open overlays, for Escape (#4645) and clicks outside (#4681)  |
| `overlayFocus.ts`                                  | Returns the focus when an overlay closes (#4679)                           |
| `overlayBase.ts`                                   | Key presses of Modal, Dialog, Sidebar and Loading, and their place (#4646) |
| `menuTriggers.ts`                                  | Finds the trigger of a menu, also if the menu is in the body (#4679)       |
| `config.ts`                                        | The defaults, and the options of all apps merged                           |
| `appConfig.ts`                                     | The options of each app (#4521)                                            |
| `texts.ts`                                         | The texts of Buefy, which the `texts` option translates (#4652)            |
| `helpers.ts`, `color.ts`, `icons.ts`               | Utilities                                                                  |
| `ssr.ts`                                           | SSR guards                                                                 |
| `createId.ts`                                      | Ids that are unique on the page, only in the browser (#4648)               |
| `getTargetInside.ts`                               | Tell clicks inside from outside, also in custom elements (#4686)           |
| `menuPosition.ts`                                  | Side and place of the menus of Dropdown and Autocomplete (#4707, #4708)    |
| `returnFocus.ts`                                   | Focus of a trigger after Escape closed its menu (#4709)                    |

## SCSS conventions

- Use Bulma CSS variables: `cv.getVar("primary")`, `cv.getVar("primary-invert")`
- Use only classes as selectors, and `rem`/`em` for `padding`, `margin` and `font-size`. Animate only `transform`, `opacity` and `filter`.
- Three CSS output variants are built: full (with Bulma reset), standalone, no-reset

## Testing conventions

- Use `shallowMount` for component isolation.
- Include snapshot tests for rendered HTML. `npm run unit` never updates snapshots. Run `npm run unit:update` only when the change is intended, and review the diff.
- For bug fixes, add a regression test that fails before the fix and passes after. Check that by temporarily reverting the fix.
- `@vue/test-utils` 2.6 keeps mount props `shallowReactive`, so objects passed through `props`/`setProps` stay raw. Keep this in mind when testing identity-sensitive behavior.
- Put assertions inside `it(...)` blocks, not `beforeEach`. `@vitest/eslint-plugin` reports standalone `expect`s.
- Mixin tests are colocated alongside the mixin file in `src/utils/`.
