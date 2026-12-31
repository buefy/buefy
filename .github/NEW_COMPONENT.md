# A new component

A checklist for who adds a component and who reviews it. A component has to be supported for all of 3.x, so agree in an issue first on what its first version has to do.

Paths are in `packages/buefy/`, unless they start with `packages/docs/`. Most examples are from Otpinput, the one-time code input.

## Files

- [ ] A folder with the component and an `index.ts` that registers and exports it: `src/components/otpinput/`
- [ ] Imported, exported and listed in the `allComponents` array in `src/components/index.ts`: see `Otpinput` there
- [ ] A `BXxxProps` type in `src/components/props.ts`: see `BOtpinputProps`
- [ ] Written with `defineComponent()` and the Options API, with only Vue APIs that Vue 3.2 has: `src/components/otpinput/Otpinput.vue`
- [ ] Comments that say what it is responsible for, see [Code comments](CODE_COMMENTS.md): the top of the script in `src/components/otpinput/Otpinput.vue`
- [ ] A new default for all instances is a field of `BuefyConfig`: `defaultIdOnInput` in `src/utils/config.ts`
- [ ] A component that code can open has `XProgrammatic` and `useX()`: `src/components/toast/index.ts`

## Look

Bulma owns the look. Buefy owns the behavior. So the component works with an app's own Bulma theme, in dark mode, and when Bulma later ships the same thing.

- [ ] Where Bulma has classes, the component renders them and doesn't restyle them: `src/components/image/Image.vue` renders `image`, and `src/scss/components/_image.scss` only has rules for `.b-image-wrapper`
- [ ] Its own classes start with `b-`: `src/scss/components/_otpinput.scss`
- [ ] States use Bulma's words, such as `is-active`, `is-small` and `is-primary`: `rootClasses` in `src/components/otpinput/Otpinput.vue`
- [ ] Colors and sizes come from Bulma's variables, without fixed colors or rules of its own for dark mode: `cv.getVar()` in `src/scss/components/_otpinput.scss`
- [ ] Its own variables are registered on the component, under a name that Bulma doesn't use: `src/scss/components/_badge.scss`
- [ ] Its Sass file uses only Bulma's utilities. Loading a Bulma component would put Bulma's rules into Buefy's CSS again: the `@use` lines of `src/scss/components/_otpinput.scss`
- [ ] The Sass file is forwarded in `src/scss/buefy.scss`: see `components/_otpinput`
- [ ] It is listed for apps that load only a part of the CSS: `packages/docs/src/pages/installation/usage/sassParts.ts`
- [ ] It doesn't reach into another component. It uses public props or shared code, such as `src/utils/openOverlays.ts`, which `src/components/dropdown/Dropdown.vue` and `src/components/modal/Modal.vue` share
- [ ] It needs no icon font. Each icon of its own has a meaning that `buefyIcons` draws: `meaning="star"` in `src/components/rate/Rate.vue`, drawn by `src/utils/buefyIcons.ts`

## Keyboard

- [ ] Everything works without a mouse: `test-browser/dropdown-keys.spec.ts`
- [ ] The focus is visible: `test-browser/focus-style.spec.ts`
- [ ] A form component joins Field: `useFormElementMixin` in `src/components/otpinput/Otpinput.vue`
- [ ] Anything that opens over the page uses the shared overlay code for Escape, focus and scrolling: `trackOverlay` and `lockScroll` in `src/components/dropdown/Dropdown.vue`

## Screen readers

- [ ] It has the right element or role, and a name. What only decorates is hidden: `aria-hidden` in `src/components/otpinput/Otpinput.vue`
- [ ] The accessibility check lists no new problem. It runs on every template in `test-browser/templates.ts`: `test-browser/axe.spec.ts`

## Texts

- [ ] Every text that people read or hear is in `texts`, so that an app can translate it: `paginationTexts` in `src/utils/texts.ts`, used in `src/components/pagination/Pagination.vue`

## Right-to-left pages

- [ ] Spaces and positions use logical properties, such as `inset-inline-end`: `src/scss/components/_otpinput.scss`
- [ ] Arrow keys and dragging follow the direction: `isRightToLeft` in `src/components/slider/Slider.vue`
- [ ] It is checked in a browser with `dir="rtl"`: `test-browser/otpinput.spec.ts`

## Server rendering

- [ ] No `window`, `document`, counters or random values while rendering. Ids come from `createId` of `src/utils/createId.ts`: see `src/components/dialog/Dialog.vue`
- [ ] A template in `test-browser/templates.ts`, which `src/server-render.spec.ts` and `test-browser/hydration.spec.ts` render: see `BOtpinput`

## Tests and types

- [ ] Unit tests next to the component: `src/components/otpinput/Otpinput.spec.ts`
- [ ] Browser tests for what jsdom can't check, such as layout, focus and real key presses: `test-browser/otpinput.spec.ts`
- [ ] The build updates the list of public types. Commit it and read the diff: `etc/buefy.api.md`

## Docs

- [ ] A page with examples, an API table and, if it has CSS variables, a table of them: `packages/docs/src/pages/components/otpinput/`
- [ ] The page is added to `packages/docs/src/router/index.ts`, `packages/docs/src/data/routes.json` and `packages/docs/src/data/menu.json`: see `otpinput` there
- [ ] `mcp.txt` and `mcp-examples.json` are regenerated with `npm run generate:mcp`: `build/generate-mcp.mjs`
