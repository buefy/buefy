# Buefy Changelog

## [3.6.0-rc.2](https://github.com/buefy/buefy/compare/v3.5.0...v3.6.0-rc.2)

### Changes since 3.6.0-rc.1

- [#4834](https://github.com/buefy/buefy/issues/4834) Fix right-to-left pages being mirrored wrongly in apps built with Vite 8, or with Lightning CSS for older browsers: the styles followed the language of the page instead of `dir="rtl"`. Browsers without `:dir()`, such as Chrome before version 120, now mirror components too. In a part with `dir="auto"`, sliders, carousels, sticky columns and icons follow the direction around it, so set `rtl` or `ltr` there.
- Work around a bug in webpack 5.114.5 ([webpack/webpack#24674](https://github.com/webpack/webpack/issues/24674)). In production builds, the clear icon of `BAutocomplete` did nothing, and `BTaginput` with `select-on-click-outside` didn't add the typed text. After a dialog over a modal closed, the focus didn't return to the modal if the button that opened the dialog was gone or disabled.

### Changes since 3.6.0-rc.0

- [#4801](https://github.com/buefy/buefy/issues/4801) Fix closed modals and dialogs staying in memory when several of them close without a key press or click in between.
- [#4802](https://github.com/buefy/buefy/issues/4802) `BAutocomplete`: Make the arrow keys about 15% faster than in 3.6.0-rc.0 with 1,000 suggestions.
- `BAutocomplete`: Fix two highlighted items with `keep-first` when the data changes while the header or footer is highlighted.
- [#4803](https://github.com/buefy/buefy/issues/4803) Say below when to use `render-on-open`.

### Before you upgrade

These are the changes that an app can notice without changing its code. The lists below have the details.

- **Fields have a stronger border.** Inputs, textareas, selects and radios look different in every app. To keep the old look, set `--bulma-input-border-strength: 0` on `:root`.
- **Buttons that only have an icon now have an English name for screen readers,** such as "Next page" or "Close". If your app is in another language, set the new option `texts`.
- **`BDropdown` has menu keys.** The arrow keys move between the items, and a menu that a key opens takes the focus. If your app does this itself, remove your code or set `defaultDropdownKeyboardNavigation: false`. Its items and trigger also get roles, which `defaultDropdownAutomaticRoles: false` turns off.
- **Escape closes one thing at a time:** the menu, modal, dialog or sidebar that was opened last. The focus then returns to where it was, and that element gets a `focus` event. There is no option for the old behavior.
- **`BDatepicker` gets one more `focus` event after a date is chosen,** because the focus returns to its field or trigger. Before, the focus was lost.
- **The list of `BAutocomplete` has other HTML.** The items are in a `div` with `role="listbox"`, so CSS such as `.dropdown-content > .dropdown-item` no longer matches.
- **More elements can be reached with Tab and react to Enter and Space:** clickable icons in fields, the clock of `BClockpicker`, slides of `BCarouselList` with `as-indicator`, and items of `BMenu` and `BNavbar` without a link. If your app has its own key listener for a clickable icon, or for a button or link in a `BTree` node, remove it, or the action runs twice.
- **A `BDropdown` closes when Tab leaves its menu,** and a disabled item with a link no longer opens the link.
- **`trap-focus` has no effect with `inline`** in `BDropdown` and the pickers. Tab leaves an inline menu now, instead of going around in it forever.
- **A click on an open `BMenuItem` with `v-model:expanded` closes it** and emits `false`. Before, it stayed open and emitted `true`. With `expanded` alone it still stays open.
- **A `BMenuItem` without a link is a button now,** so a button, link or dropdown in its `label` slot is inside another button. The examples in our docs of 3.5.0 had a dropdown there. Put it next to the item, as the examples do now.
- **`aria-label` on `BCheckbox`, `BRadio`, `BSwitch` and `BProgress` is on the native element** instead of the root, so a selector such as `label[aria-label="…"]` no longer matches.
- **A `BButton` with `loading` ignores clicks,** also from the keyboard and from `trigger('click')` in tests.
- **Props that had no effect now work:** `message` of `BMessage`, and `icon`, `icon-pack`, `loading`, `rounded` and `size` of `BColorpicker`. So do `--bulma-rate-color` and a few other variables. If your app already sets one, check the look.
- **Pages with `dir="rtl"` are mirrored.** If your app has its own CSS or code for this, check whether you still need it, or a part can turn twice.
- **Options belong to one app.** If a second app on the page used the options of the first one, pass them to both.
- **`customContentClass` of `BDialog` can be a string, an array or an object in TypeScript.** Code that reads it as a `string` has to check the type first.
- **The bundle is larger.** All components together add about 30 kB of JavaScript and 7 kB of CSS (gzip).
- **Pages with hundreds of `BDropdown`s load a bit slower,** because each one does more. Turn on `render-on-open` for them, or `defaultRenderOnOpen` for the whole app: a menu then renders its items when it opens for the first time. 200 dropdowns with 30 items each took about 60 ms instead of 260 ms in our test, and 230 ms in 3.5.0. The HTML from a server then has no items of closed menus, so search engines don't find links in them, and the first opening is slightly slower.
- **Sortable columns of `BTable` can need up to 24px more,** because they keep room for the arrow. Short columns get wider, and a table with `:mobile-cards="false"` that just fitted on a phone can scroll sideways.
- **Fields with addons have a `z-index`.** Inputs, selects and colored buttons in them have at least `1`. Give a sticky element of your own that should cover them `4` or more.
- **Tests:** most snapshots change. `shallowMount(BTable)` needs `stubs: { BTableColumns: false, BTableContent: false, BTableRow: false }`, and `shallowMount(BTabs)` and `shallowMount(BSteps)` need `stubs: { BTabbedButtons: false }`. In Testing Library, find the input of an autocomplete with `getByRole('combobox')` and its items with `option`. A test that closes a menu and a modal with Escape has to press it twice, and one that opens a picker with `trigger('keyup.enter')` has to trigger `keydown.enter` first. `element.click()` and `trigger('click')` now open a `BDropdown` with the `hover` trigger. A focused button of `BNumberinput` at its limit has `aria-disabled` instead of `disabled`.

### Features

Whole app

- [#4652](https://github.com/buefy/buefy/issues/4652) Add the option `texts`, which sets all texts of Buefy in one language: `app.use(Buefy, { texts: french })`. The type `BuefyTexts` finds missing and misspelled texts, and `englishTexts` is there to copy. Props and options for a single text, such as `defaultDialogConfirmText`, still win. Components that are on the page keep their texts when the language changes, until you change the `key` of an element around them.
- [#4652](https://github.com/buefy/buefy/issues/4652) Name the buttons and fields that had no name for screen readers: the arrows of `BPagination`, `BDatepicker`, `BSteps`, `BCarousel` and `BCarouselList`, the buttons of `BNumberinput`, the close buttons of `BNotification`, `BMessage` and `BTag`, the selects of `BDatepicker` and `BTimepicker`, and the sort, search and details controls of `BTable`. The names are in English unless you set `texts`. Names that your app sets win, and an empty text leaves the name out.
- [#4521](https://github.com/buefy/buefy/issues/4521) Keep the options of each app apart. `app.use(Buefy, options)`, `$buefy.config.setOptions()` and `useConfigComponent()` only change their own app, so a server can use different options for each visitor. `ConfigProgrammatic.setOptions()` still changes every app. On a server, `ConfigProgrammatic.getOptions()` no longer has the options of `app.use()`.
- [#4717](https://github.com/buefy/buefy/issues/4717) Add the plugin `BuefyOptions` for apps that import single components: `app.use(BuefyOptions, options)` sets the options without registering components. It also adds `$buefy.config` and `useConfigComponent()`. The separate files in `buefy/dist/components` don't see its options.
- [#4213](https://github.com/buefy/buefy/issues/4213) Add the option `icons`, which says where icons come from: `pathIcons` for SVG paths such as those of `@mdi/js`, `componentIcons` for components such as those of Lucide or Tabler, or your own function, for example for an SVG sprite. With `buefyIcons`, Buefy's own icons need no icon font. Without the option, nothing changes. See the new page "Icon Sources".
- [#4844](https://github.com/buefy/buefy/issues/4844) Experimental, and it can change in any release: add the option `cssAdapter` and `defineCssAdapter()`, which give components the classes of another CSS framework. For now, these are `BButton`, `BIcon`, `BField`, `BInput`, `BNumberinput`, `BSelect`, `BCheckbox`, `BRadio`, `BSwitch`, `BDropdown`, `BAutocomplete` and `BModal`. Without the option nothing changes. See the new page "CSS Adapters".
- [#4654](https://github.com/buefy/buefy/issues/4654) Add `dist/css/versions/buefy-only.css`, with only the rules of Buefy, for apps that load Bulma themselves.
- [#4230](https://github.com/buefy/buefy/issues/4230) Add `dist/css/versions/buefy-no-reset-no-spacing.css` for apps that use Buefy next to Tailwind CSS. It leaves out Bulma's reset and its spacing helpers, whose names Tailwind has too. The new page "Buefy next to Tailwind" explains the setup.
- Respect the system setting for less motion. For users who ask for it, overlays, menus, notices and slides change at once, and colors don't fade. Spinners still turn. The page "Change the Look" shows how to get the motion back.
- Show what is chosen and what has the focus in high contrast modes, such as the contrast themes of Windows.
- [#4661](https://github.com/buefy/buefy/issues/4661) Mark props that have no effect as deprecated in the types, such as `width` of `BDialog` and `locale` of `BInput`. Nothing is removed. The new page "Deprecations" says what to use instead.

Form components

- Make the borders of inputs, textareas, selects and radios stronger, with a contrast of 3:1 in light and dark mode. Pickers, autocompletes, tag inputs and number inputs have the same border. Change it with `--bulma-input-border-strength` or the Sass variable `$input-border-strength`: `0` is the old look, and more than `1` is stronger, which a colorful theme can need. If you set Bulma's `$input-border-l` or `$input-border-color` in Sass, your borders stay, except those of radios. Fields with a type, such as `is-warning`, get a darker or lighter shade of their color in Chrome 122, Firefox 135, Safari 18 and later.
- [#4659](https://github.com/buefy/buefy/issues/4659) Add the `id-on-input` prop to the form components, and the option `defaultIdOnInput` for all of them. The `id` then goes to the native element, while `class` and `style` stay on the root element. It is off by default. `BSlider` and `BRate` don't have it.
- [#4366](https://github.com/buefy/buefy/issues/4366) Add `BOtpinput`, a field for one-time codes with a box for each character. It accepts digits, or letters and digits with `mode="alphanumeric"`, pasted codes and codes that a phone suggests from a message, and sends `complete` when the code is full. By [@mouadTaoussi](https://github.com/mouadTaoussi) in [#4757](https://github.com/buefy/buefy/pull/4757)
- Add the `render-on-open` prop to `BDropdown`, `BAutocomplete`, `BTaginput`, `BDatepicker`, `BTimepicker`, `BClockpicker`, `BDatetimepicker` and `BColorpicker`, and the option `defaultRenderOnOpen` for all of them. The content of a closed menu is then rendered when it opens for the first time, so a page with many of them loads much faster. It is off by default. Links in such a menu are not in the HTML of a server, code that looks into a closed menu finds nothing, and the first opening is slower.

By component

- [#4648](https://github.com/buefy/buefy/issues/4648) `BAutocomplete`, `BTaginput`: Tell screen readers about the suggestions. The input has the role `combobox`, the list `listbox` and the items `option`, and the highlighted item is announced. Name the input with a label or `aria-label`. Textareas and inputs with a type such as `number` keep their role, and so does an input with a `role` of your own.
- [#4607](https://github.com/buefy/buefy/issues/4607) `BCarousel`: Pause the autoplay while the keyboard focus is in it, as with the mouse. Turn both off with `:pause-hover="false"`.
- [#4607](https://github.com/buefy/buefy/issues/4607) `BCarouselList`: With `as-indicator`, make each slide a button for the keyboard. Its name is the `alt` of the item, or else its number. Don't put links or buttons in the `item` slot then.
- [#4607](https://github.com/buefy/buefy/issues/4607) `BClockpicker`: Support the keyboard in the clock. Enter in the input opens the clock and moves the focus into it. The arrow keys, Page Up, Page Down, Home and End choose the time, and Enter confirms it. `hours-label` and `minutes-label` are also the names for screen readers.
- [#4761](https://github.com/buefy/buefy/issues/4761) `BDropdown`: Support the arrow keys, Home, End and typing the first letters. Opening a menu with a key moves the focus to its first item, to the selected one with `aria-role="listbox"`, or to a search field at the start. The down and up arrow go from that field to the items and back. Menus with `aria-role="dialog"` and the pickers don't change. Turn it off with `:keyboard-navigation="false"` or `defaultDropdownKeyboardNavigation`.
    - Enter pressed twice on the trigger now chooses the first item instead of closing the menu.
    - A `@keyup.enter` on the first item or on the search field runs when Enter opens the menu. Use `@keydown.enter` instead.
    - The Menu key and Shift+F10 move the focus into a menu with the `contextmenu` trigger. It returns when the menu closes.
    - If the item with the focus is removed or hidden, the focus goes to the search field or the next item.
- [#4761](https://github.com/buefy/buefy/issues/4761) `BDropdown`: Give the items the role that fits the `aria-role` of the menu, and let `aria-haspopup` on the trigger follow it. In a menu with `v-model`, the items have the role `menuitemradio` or `menuitemcheckbox` and say whether they are checked. An `aria-role` or `role` on an item wins. `aria-label` now names the menu and is no longer on the outer element, and a listbox without one is named like its trigger. Turn it off with `:automatic-roles="false"` or `defaultDropdownAutomaticRoles`.
- `BDropdown`: Without `trap-focus`, close the menu when Tab leaves it.
- [#4213](https://github.com/buefy/buefy/issues/4213) `BIcon`: Add the `meaning` prop. `<b-icon meaning="close" />` shows the close icon of whatever source the app uses. It needs `app.use(Buefy)` or `app.use(BuefyOptions)`.
- [#4213](https://github.com/buefy/buefy/issues/4213) `BIcon`: Add `--bulma-icon-adapter-size`, and the same with `-small`, `-medium` and `-large`, for the size of SVG icons from the option `icons`. A medium one is 2rem, and 2.25rem with the icon font.
- [#4607](https://github.com/buefy/buefy/issues/4607) `BInput`, and the components that use it: Make clickable icons buttons for the keyboard and screen readers. `icon-click` and `icon-right-click` also fire for the keyboard. Name the icons with the new props `aria-icon-label` and `aria-icon-right-label`, or they are named after the icon, such as "magnify". `BAutocomplete`, `BDatepicker` and `BDatetimepicker` have `aria-icon-right-label`.
- [#4607](https://github.com/buefy/buefy/issues/4607) `BInput`, `BAutocomplete`: Name the button that reveals a password "Show password", and the `clearable` icon "Clear". Change this with `texts`, or with the props `aria-password-reveal-label` and `aria-clear-label`.
- `BMenuItem`: Support the keyboard. Items without a link are buttons that Tab reaches, so don't put another button or link in their `label` slot. Items with a submenu have `aria-expanded`. Tab skips disabled items, also if they are links. Items with a key listener of your own stay as they were, and attributes that you set win.
- [#4101](https://github.com/buefy/buefy/issues/4101) `BModal`: Add the option `container` to `$buefy.modal.open()`, a selector of the element that the modal covers instead of the whole page. The element needs a `position` such as `relative`. Close the modal before you remove or hide the element, or the page stays locked. It has no effect on a `BModal` in a template.
- `BNavbar`: Support the keyboard for a `BNavbarItem` with a `@click` listener and no link. Space opens the burger menu and `BNavbarDropdown`, which has `aria-expanded`. Items with a key listener of your own stay as they were.
- `BTable`: Name the checkboxes for screen readers. The one of a row is called "Select row" and what its first column shows, such as "Select row Jesse". A server uses the number of the row. Change the names with `texts` or the new props `aria-check-all-label` and `aria-check-row-label`. Set the second one if your own CSS hides the first cell. The table then contains hidden texts and ids, which `textContent` includes.
- `BTable`: Let the keyboard scroll a wide table with `scrollable`. When nothing in the table takes the focus, the box around it does, and screen readers call it by the `caption`, or "Scrollable table" (`table.scrollArea` in `texts`). The loading overlay now covers the whole table instead of scrolling away.
- [#4760](https://github.com/buefy/buefy/issues/4760) `BTable`: Render only the rows that change. With 5000 rows, selecting one takes about 16 ms instead of 580 ms in Chromium, and checking all takes 1 s instead of 2.6 s. Sorting text is about twice as fast. `$parent` in a cell has one more component between it and the table. If you change rows that aren't reactive and call `$forceUpdate()` in the same tick as `selected` or `checked-rows` change, call it after `nextTick()`.
- [#4650](https://github.com/buefy/buefy/issues/4650) `BTabs`, `BSteps`: Render the buttons and the active item on a server. They were missing until the page had loaded.
- [#4760](https://github.com/buefy/buefy/issues/4760) `BTree`: Open and update large trees faster. With 3000 nodes, expanding all takes about 0.3 s instead of 2.5 s in Chromium.

### Fixes

Whole app

- [#4653](https://github.com/buefy/buefy/issues/4653) Follow the text direction in pages with `dir="rtl"`: spaces, borders and round corners of most components are on the other side. `direction` in CSS alone isn't enough. `BSelect`, and the side on which menus, tooltips, sidebars and notices open, don't follow it yet.
- [#4753](https://github.com/buefy/buefy/issues/4753) Turn around icons that point to one side in right-to-left pages: the arrows of `BPagination`, `BDatepicker`, `BSteps` and the carousels, the icons that open a table row or a tree node, and the arrow of `BBreadcrumb`. Icons that your app already swapped, for example with `defaultIconPrev`, stay as they are.
- [#4753](https://github.com/buefy/buefy/issues/4753) Fix the left and right arrow keys going the wrong way in `BTabs`, `BDatepicker` and `BTree` in right-to-left pages.
- [#4735](https://github.com/buefy/buefy/issues/4735) Fix variables that had no effect: `--bulma-rate-color`, `--bulma-notices-box-shadow` on `.notices`, and the Sass variables `$progress-value-color` and `$progress-value-color-invert`.
- [#4652](https://github.com/buefy/buefy/issues/4652) Fix options that are `null` by default turning into an empty object when an app sets them to `null`. `defaultDialogConfirmText: null` showed `{}` on the button.
- Fix the keyboard focus being hard or impossible to see on `BTree`, `BCheckbox`, `BCheckboxButton`, `BRadio`, `BRadioButton`, `BSwitch`, `BUpload` and the read-only fields of `BDatepicker` and `BClockpicker`. Change the outline with Bulma's `--bulma-focus-*` variables.

Overlays: modals, dialogs, sidebars, loadings and menus

- [#4645](https://github.com/buefy/buefy/issues/4645), [#4709](https://github.com/buefy/buefy/issues/4709) Fix Escape closing everything that is open. It closes only what was opened last, including dropdowns, pickers and autocompletes. If that is a modal, a dialog or a full page loading that can't be canceled, the ones below stay open too. Escape also closes a menu that is open by hovering, and does nothing while it belongs to an input method, such as one for Japanese.
- [#4679](https://github.com/buefy/buefy/issues/4679) Fix the focus getting lost when a `BModal`, `BDialog` or `BSidebar` closes. It returns to the element that had it before, or to the trigger of the menu that element was in. If your app moves the focus itself, that wins.
- [#4680](https://github.com/buefy/buefy/issues/4680) Fix Shift+Tab leaving a `BModal` or `BDialog` right after it opens, and a click on the text or background of a `BDialog` taking the focus out of it. The root element of a `BDialog` has `tabindex="-1"`, unless `trap-focus` is off.
- Fix Tab in a modal or menu with `trap-focus` going to the first field from an element with `tabindex="-1"` in the middle, and leaving a menu that is the last thing in a modal. A Tab whose default was prevented is ignored.
- [#4686](https://github.com/buefy/buefy/issues/4686) Fix `BDropdown`, `BAutocomplete` and `BTooltip` closing with a click on something inside that disappears with that click, such as a "more" link, and with clicks inside when Buefy runs in a custom element.
- [#4711](https://github.com/buefy/buefy/issues/4711) Fix a menu, or a fixed `BSidebar`, closing with a click in a menu inside it that has `append-to-body`.
- [#4708](https://github.com/buefy/buefy/issues/4708) Fix menus with `append-to-body` staying behind when a part of the page scrolls or their trigger changes its size.
- Fix a menu, list or tooltip staying on the page with `append-to-body`, or being open again later, when your app closes the `BModal` or `BSidebar` around it. It closes with it and emits its usual events. A menu with `:can-close="false"`, or a tooltip with `:auto-close="false"`, only closes with `append-to-body`.
- [#4647](https://github.com/buefy/buefy/issues/4647) Explain why dialogs, modals, loadings, notifications, snackbars and toasts can't be opened from code on a server. The error says to call it in the browser, for example in `onMounted()`. With `defaultProgrammaticPromise`, a dialog rejects its promise with it.

By component

- [#4707](https://github.com/buefy/buefy/issues/4707) `BAutocomplete`: Fix the list opening on the wrong side or in the wrong place. With `dropdown-position="auto"`, it opens upward only if it doesn't fit below and there is more room above, also when more items load.
- [#4706](https://github.com/buefy/buefy/issues/4706) `BAutocomplete`, `BDropdown`: Fix the list staying open when the component is disabled. The list of a `BAutocomplete` also closes when its page is hidden by `<keep-alive>`.
- [#4710](https://github.com/buefy/buefy/issues/4710) `BAutocomplete`: Fix selecting an item that isn't visible. The confirm keys and `select-on-click-outside` do nothing while the list is closed, so tests have to open it first. With `keep-first`, a new search scrolls back to the first item. In a `BTaginput` with `allow-new`, the typed text is added instead.
- [#4741](https://github.com/buefy/buefy/issues/4741), [#4743](https://github.com/buefy/buefy/issues/4743) `BAutocomplete`: Fix `type="textarea"` throwing an error on focus and treating a click in it as one outside. Enter adds a new line if no item is highlighted, and Shift+Enter always does. The up and down arrow keys move the cursor while the list is closed.
- [#4607](https://github.com/buefy/buefy/issues/4607) `BAutocomplete`: Fix `clearable` ignoring your own right icon while the field is empty. A click on it emits `icon-right-click`. The clear icon does nothing while the field is disabled.
- `BAutocomplete`: Fix the highlighted item having no background if you set another `$cssvars-prefix` in Bulma.
- `BAutocomplete`: Fix two highlighted items with `keep-first` when the data changes while the header or footer is highlighted.
- `BButton`: Fix a button with `loading` reacting to the keyboard, so that Enter could send a form twice. It keeps the focus and has `aria-busy` and `aria-disabled`, so tools such as Playwright wait until it has loaded. Elements around it still get the click.
- `BCarousel`: Fix a click on an arrow or an indicator starting autoplay again while the mouse is still over it.
- [#4753](https://github.com/buefy/buefy/issues/4753) `BCarousel`, `BCarouselList`: Go from right to left in right-to-left pages, with the arrows and dragging. The items of `BCarouselList` moved out of view there.
- `BCarouselList`: Fix `as-indicator` cutting off the active slide with fewer than three slides in view, or moving it out of view with `repeat`.
- `BCheckbox`: Fix an empty `id` on the input without `input-id`, and `aria-labelledby` hiding the element that names a checkbox without text.
- `BCheckbox`, `BCheckboxButton`, `BRadio`, `BRadioButton`, `BSwitch`: Fix `aria-label` landing on the element around the input. It now names the input, and wins over the text. Selectors such as `label[aria-label]` no longer match.
- `BClockpicker`: Fix a disabled inline clock changing its time with the mouse or a finger, and the mouse choosing hours that `increment-hours` doesn't show.
- `BClockpicker`: Fix the low contrast of AM and PM, and of the chosen button and the numbers in the dark theme.
- `BColorpicker`: Fix the button ignoring `icon`, `icon-pack`, `loading`, `rounded` and `size`. The name of the color has the code font, as intended.
- `BDatepicker`: Fix the focus getting lost after a date is chosen, or with Tab after typing one. It returns to the field or trigger, so an app gets one more `focus` event. After a touch, an editable field doesn't get it, so that the keyboard of the phone stays closed.
- `BDatepicker`: Fix the calendar opening at today instead of `focused-date` after the date is cleared.
- `BDatepicker`: Fix `range` with `editable` reading only the first date of a typed range.
- `BDatepicker`, `BTimepicker`, `BClockpicker`, `BDatetimepicker`: Fix `editable` losing or changing dates and times in languages with other digits, hidden direction marks or another calendar, such as Arabic, Persian, Bengali and Thai. The year of the Buddhist, Persian, Islamic, Japanese and Taiwanese calendars is converted.
- `BDatepicker`, `BDatetimepicker`: Fix calendars being cut off on narrow phones. The cells get less padding when there is too little room.
- [#4651](https://github.com/buefy/buefy/issues/4651) Date pickers: Fix the wrong day being marked as today after server-side rendering, when the server is in another time zone.
- [#4651](https://github.com/buefy/buefy/issues/4651) Pickers: Fix `mobile-native` staying broken on phones after server-side rendering.
- Pickers: Fix the menu opening when Enter on another element moves the focus to the picker.
- [#4733](https://github.com/buefy/buefy/issues/4733) `BTimepicker`, `BClockpicker`, `BColorpicker`, `BNumberinput`, `BTaginput`: Fix the message of the browser being shown instead of `validation-message`. In `BColorpicker`, this is about its native input.
- [#4724](https://github.com/buefy/buefy/issues/4724), [#4728](https://github.com/buefy/buefy/issues/4728) `BDatetimepicker`: Fix the methods `focus()` and `checkHtml5Validity()`, and `use-html5-validation` and `validation-message` being ignored.
- `BDatetimepicker`: Fix the text field ignoring `enableSeconds` and `hourFormat` of the `timepicker` prop when it starts with a value. It showed "1/2/2026, 3:04 PM" instead of "1/2/2026, 15:04:05".
- `BDialog`: Fix a dialog in a template throwing an error, or closing another dialog, when `v-model` opens it again. It starts without the text and error of the last time.
- `BDialog`: Fix long titles running out of the dialog, and an error when `container` is an empty text.
- `BDialog`: Fix Enter in the field confirming again while the dialog is loading.
- `BDialog`: Fix a warning and a TypeScript error when `custom-content-class` is an array or an object. Code that reads `customContentClass` as a `string` has to check the type first.
- `BDialog`, `BSnackbar`, `BDropdown`, `BDatepicker`, `BDatetimepicker`, `BColorpicker`: Fix dialogs that had no name for screen readers: a `BDialog` with an `aria-role`, a `BSnackbar` with a button, and the menus with the role `dialog`.
- `BDropdown`: Fix Enter and Space doing nothing with the `hover` trigger. They open and close the menu.
- `BDropdown`: Fix the menu never showing for the mouse with the `hover` trigger and `append-to-body`.
- `BDropdown`: Fix the menu opening off the screen in right-to-left pages with `append-to-body`.
- `BDropdown`: Fix Tab going around forever in an inline menu, and in inline pickers. `trap-focus` has no effect with `inline` any more. In the menu of a `BDatetimepicker`, Shift+Tab goes back from the time to the day.
- `BDropdown`: Fix the menu staying active, and keeping the page locked on phones, when `inline` is turned on while it is open.
- `BDropdownItem`: Fix the link of a disabled item with `has-link` still being followed. Your own `@click` on the link still runs. Disabled items have `aria-disabled`, so `click()` of Playwright waits for them.
- `BDropdownItem`: Fix separators in a menu with the role `list` or `listbox` being announced as items.
- `BField`: Fix the border of a field running through its label with `label-position="on-border"`. If your fields have their own background, set the same color as `--bulma-input-background-color`.
- `BField`: Fix `--bulma-label-weight` having a value that is not a font weight.
- `BField`: Fix long texts running out of a group with `grouped` and `group-multiline`.
- `BField`: Describe its controls once instead of twice when it changes.
- [#4744](https://github.com/buefy/buefy/issues/4744) `BInput`: Fix icons covering the text with `type="textarea"`.
- `BLoading`: Fix the background being light in dark mode. A `$loading-background` or `$scheme-main` that you set in Sass is used as it is.
- `BMenuItem`: Fix an item with `v-model:expanded` not closing with a click. `update:expanded` sends `false` then. An item with only `expanded` stays open.
- `BMessage`: Fix the `message` prop being ignored without a slot. It is shown as text, not as HTML.
- `BNavbar`: Fix the menu staying open when a click removes the clicked item, such as "Log out" ([#4686](https://github.com/buefy/buefy/issues/4686)).
- `BNavbar`: Fix Escape in the open mobile menu losing the focus, which goes to the burger. If a modal, dropdown or other overlay is open, Escape closes that first.
- `BNavbarDropdown`: Fix Enter closing the menu right after opening it, if it is a link with `href`, a `router-link` or a button.
- `BNumberinput`: Fix the keyboard focus getting lost when a button reaches `min` or `max`. The button has `aria-disabled` instead of `disabled` until the focus leaves it.
- `BProgress`: Fix `aria-label`, `aria-labelledby`, `aria-describedby` and `aria-valuetext` landing on the wrapper. They are on the `<progress>` element, unless the wrapper has a `role` or the `bar` slot is used.
- [#4798](https://github.com/buefy/buefy/issues/4798) `BRate`: Fix a partly filled star showing as a small one with a component for icons, such as Font Awesome's. The class `is-half` is now on a box around the icon, so snapshots of a disabled rating can change, and your own styles for `.icon.is-half` need `.is-half .icon` instead.
- `BRate`: Fix the stars keeping the vote instead of the new value when an app disables the rating under the pointer.
- [#4719](https://github.com/buefy/buefy/issues/4719) `BSelect`: Fix the HTML of a server showing the first option instead of the selected one or the placeholder.
- [#4681](https://github.com/buefy/buefy/issues/4681) `BSidebar`: Fix a click in a modal, dialog, loading or sidebar closing a fixed sidebar that was opened before it.
- [#4753](https://github.com/buefy/buefy/issues/4753) `BSlider`: Start on the right in right-to-left pages, also for the mouse and the left and right arrow keys.
- `BTable`: Fix the select on phones not showing `mobile-sort-placeholder`, and not showing the sorted column with `sort-multiple`, where its buttons failed. The buttons are disabled while no column is sorted.
- `BTable`: Fix the arrow and `aria-sort` of the sorted column getting lost when `columns` are built again.
- `BTable`: Fix the sort arrow covering the header text in a narrow column. Sortable columns keep room for it.
- `BTable`: Fix a caption with `:show-caption="false"` being hidden from screen readers too. It has the class `is-caption-hidden` instead of `display: none`.
- `BTable`: Fix rows that Vue can't make reactive, such as those of a frozen array, being checked again instead of unchecked.
- `BTable`: Declare the props `pagination-simple` and `pagination-size`, which TypeScript refused.
- [#4753](https://github.com/buefy/buefy/issues/4753) `BTable`: Fix sticky columns scrolling out of view in right-to-left pages.
- `BTable`: Fix the first sticky column covering a part of the checkboxes with `sticky-checkbox`.
- `BTabs`: Fix vertical tabs moving the focus when something inside them has already used the arrow key.
- `BTaginput`: Fix the focus getting lost at `maxtags`. The box around the tags takes it, and the input gets it back when there is room.
- [#4751](https://github.com/buefy/buefy/issues/4751) `BTimepicker`, `BClockpicker`: Fix the minutes being shown before the hours in right-to-left pages.
- `BTooltip`: Fix automatic tooltips being cut off by the edge of the window. They choose the side where the most fits. Closed ones with `append-to-body` are no longer measured when the window changes size.
- `BTree`: Fix the checkboxes with `lazy` ignoring children that are loaded later. They are checked and unchecked with their parent, and decide its state. Children that load below a checked node are checked too, so `update:checkedKeys` can fire when a node is opened. If some of them are already in `checked-keys`, nothing is added.
- `BTree`: Fix an error when `checked-keys` or `expanded-keys` is set to `null`. It counts as empty.
- `BTree`: Fix missing icons with Font Awesome. If you add icons one by one, add `faCaretRight`, `faCaretDown`, `faFolder`, `faFolderOpen`, `faFile`, `faSpinner` and `faExclamationCircle`. Custom icon packs can set other names in `internalIcons`.
- `BTree`: Fix the tree taking Enter and Space from buttons, links and fields inside a node, and the arrow keys, Home and End from text fields and selects. A key on a button now clicks the button, and the node with it, as the mouse does. Use `@click.stop` to keep the node out of it.

### Chores & Dependency Updates (docs)

- [#4652](https://github.com/buefy/buefy/issues/4652), [#4753](https://github.com/buefy/buefy/issues/4753) Explain how to translate the texts, with a complete French file, and how right-to-left pages work.
- [#4654](https://github.com/buefy/buefy/issues/4654) Explain which stylesheet fits an app, and how to load only some styles.
- [#4761](https://github.com/buefy/buefy/issues/4761) List the keys and roles of `BDropdown`, and compare the components to choose a value with.
- Correct the pages of `BClockpicker`, `BCollapse`, `BMenu`, `BSidebar` and `BSkeleton`.

### Chores & Dependency Updates

- Add `THIRD-PARTY-NOTICES.md` to the package. The SVG paths of Buefy's built-in icons are from Material Design Icons (Apache License 2.0).
- [#4644](https://github.com/buefy/buefy/issues/4644), [#4646](https://github.com/buefy/buefy/issues/4646) Test how overlays behave together, and share their code for the scroll lock, the key listener and the position.
- [#4760](https://github.com/buefy/buefy/issues/4760) Measure `BTable` and `BTree` with a lot of data.
- Build the normal and the minified files in one run, and cache lint, format and type checks.

## [3.5.0](https://github.com/buefy/buefy/compare/v3.4.2...v3.5.0)

**Security:** includes the fixes of 3.4.2 for `BCarouselList`, `BPagination` and `BSlider`, see below.

### Features

- [#4432](https://github.com/buefy/buefy/issues/4432) Link the label of a `BField` to its control, or name the group of controls with it. A click on a label now acts like a click on the control: it opens pickers and the file dialog, and a click handler around the field runs twice. `label-for` always wins. Snapshots change.
- [#4617](https://github.com/buefy/buefy/issues/4617) Link the message of a `BField` to its control with `aria-describedby`, and set `aria-invalid` on the control while the field is `is-danger`. A value that your app sets is kept, except on `BCheckbox`, `BRadio`, `BSwitch` and `BSlider`. Snapshots change.
- [#4618](https://github.com/buefy/buefy/issues/4618) Check the props of Buefy's components in templates: add `buefy/global` to `types` in `tsconfig.json` if your app uses `app.use(Buefy)`. Nothing changes until you do. Needs Vue 3.4, or 3.5 with `nodenext`.

### Fixes

- [#4689](https://github.com/buefy/buefy/issues/4689) Fix `status-icon` being ignored by the pickers, `BNumberinput`, `BAutocomplete` and `BTaginput`.
- [#4690](https://github.com/buefy/buefy/issues/4690) Fix options and Sass variables that had no effect: `defaultDatepickerNearbyMonthDays` in `BDatetimepicker`, `$icon-svg-height` and `$slider-tick-to-track-ratio`. The default of the last one is now 2, which is what the slider always used. If your app calculates with it, check the result. `--bulma-icon-svg-height` is now only set when it differs from the width.
- [#4687](https://github.com/buefy/buefy/issues/4687) Fix `BTable` reporting the wrong position in drag events when a row or column is dragged by touch. If your app corrects it, remove that.
- [#4700](https://github.com/buefy/buefy/issues/4700) Fix a drag of a `BTable` row or column going on after the browser canceled the touch.
- [#4698](https://github.com/buefy/buefy/issues/4698) Fix `modal.open()` and `dialog.confirm()` showing no content when the same options are used again and `content` or `message` is an array of VNodes.
- [#4704](https://github.com/buefy/buefy/issues/4704) Fix the error when a notification opened from code is closed twice, and the endless loop when a modal or loading is closed in its own `onClose`. `onClose` of a modal, loading, toast, snackbar or notification opened from code now runs once, and `isActive` of a modal or loading is already `false` while it runs.
- [#4722](https://github.com/buefy/buefy/issues/4722) Fix Cancel in a `BSnackbar` with `pause-on-hover` doing nothing while the mouse is over it. The action button now closes it at once too, and a double click runs `onAction` once.
- [#4716](https://github.com/buefy/buefy/issues/4716) Fix the contrast of `is-dark` and `is-light` in `BNotification`, and of `is-light` in `BTag`.
- [#4729](https://github.com/buefy/buefy/issues/4729) Fix `useId()` of Vue 3.5 giving the same id on the page and in what is opened from code.
- [#4756](https://github.com/buefy/buefy/pull/4756) Fix `BTable` not showing rows that are added, removed or replaced in a reactive `data` array while it is sorted, filtered or paginated. **If such a table has inputs in its cells, set `custom-row-key`,** or typing can go into another record when rows change. With it, inputs also stay when a row is added above them. `data` can also be `null`.
- [#4756](https://github.com/buefy/buefy/pull/4756) Fix Tab leaving an open modal or dropdown whose last control is one that Tab skips.
- [#4756](https://github.com/buefy/buefy/pull/4756) Fix `BTree` with checkboxes: a click moves the focus to the node, and screen readers no longer hear the checkbox twice. Space only checks a node and no longer emits `node-click`. Enter still checks it and expands or collapses it.
- [#4756](https://github.com/buefy/buefy/pull/4756) Fix `BTree` ignoring `size`.
- [#4756](https://github.com/buefy/buefy/pull/4756) Fix `#message` and `#label` slots of `BField` that are added or removed later.
- [#4756](https://github.com/buefy/buefy/pull/4756) Fix pickers with `open-on-focus` closing again after a click on their label in Safari, and `BTimepicker` after any click on it.
- [#4756](https://github.com/buefy/buefy/pull/4756) Fix the error when a loading opened with `loading.open()` and no options is closed.
- [#4432](https://github.com/buefy/buefy/issues/4432) Fix `focus()` and the validation of `BInput` after `type` changes to or from `textarea`.
- [#4671](https://github.com/buefy/buefy/issues/4671) Fix a click on a `BCarouselItem` being emitted several times when the mouse moved a little.
- [#4688](https://github.com/buefy/buefy/issues/4688) Fix `aria-label` of `BDialog` being ignored.
- Fix an inline `BDatepicker` taking the focus, and scrolling the page to itself, when the app changes its value or when today can't be selected.
- Fix `<b-button outlined>` without a type having the color of the page. On a dark area in the light theme, give it a type, such as `is-white`.
- Fix the active tab of `BTabs` with `is-toggle` or `is-boxed` losing its background after a click.
- Show an outline on a tab of `BTabs` that has the keyboard focus. Change it with `$tabs-focused-outline` or `--bulma-tabs-focused-outline`.

### Chores & Dependency Updates (docs)

- [#4756](https://github.com/buefy/buefy/pull/4756) Add Learn, a section with 54 short lessons and a live editor, and a Playground.
- [#4756](https://github.com/buefy/buefy/pull/4756) Show a `BTree` in a dropdown, and list its keys.
- [#4705](https://github.com/buefy/buefy/issues/4705) Explain that VNodes must be created anew for each toast, snackbar, notification, dialog or modal.
- [#4789](https://github.com/buefy/buefy/pull/4789) Search every heading and prop of the docs, not only the names of pages.
- [#4790](https://github.com/buefy/buefy/pull/4790) Open the examples of the docs in the Playground.
- [#4788](https://github.com/buefy/buefy/pull/4788) Load only what a page of the docs uses, so that pages open faster.
- [#4787](https://github.com/buefy/buefy/pull/4787) Keep examples inside their box on every screen size.
- [#4786](https://github.com/buefy/buefy/pull/4786) Repair the guides, the customizer and the labels of examples.
- [#4784](https://github.com/buefy/buefy/pull/4784) Repair the search and the menu on phones.
- [#4696](https://github.com/buefy/buefy/issues/4696) Correct variables and examples of the docs that did nothing.

### Chores & Dependency Updates

- [#4619](https://github.com/buefy/buefy/issues/4619) Run the browser tests in Firefox and WebKit too.
- [#4699](https://github.com/buefy/buefy/issues/4699) Run the hydration tests on Vue 3.2, 3.3 and the newest 3.x too.

## [3.4.2](https://github.com/buefy/buefy/compare/v3.4.1...v3.4.2)

### Security

- `BCarouselList` now sets only known keys of an item on its image. Earlier releases, since 0.9.7, set every key, so an item that someone else can shape, such as an object from parsed JSON, could run scripts in the page (XSS). Items whose keys your app chooses itself, and the `item` slot, were not affected.
    - An item can have `image`, the props of `BImage`, `class`, `style`, `id`, `title`, `role`, `tabindex`, `lang`, `dir`, `hidden`, `draggable`, `translate`, microdata such as `itemprop`, `data-*`, `aria-*` and listeners such as `onLoad`. Other attributes are now left out. They had no effect on the image, but can disappear from your snapshots.
- Fix a page or server that hangs when `BPagination` or `BTable` gets a huge current page together with `0` per page, or `BSlider` with `ticks` gets a negative `step` or a huge range. The `ratio` of `BImage` can't slow the page down anymore either. A slider now shows at most 10,000 ticks.

## [3.4.1](https://github.com/buefy/buefy/compare/v3.4.0...v3.4.1)

### Security

- `BTable` with the `columns` prop now shows values as text. Every release from 0.9.0 to 3.4.0 rendered them as HTML, so a value that someone else can set, such as a user's name, could run scripts in the page (XSS). Tables with `<b-table-column>` and `{{ }}` were not affected.
    - **If you relied on HTML in these cells,** you now see it as written, such as `<br>`, `<a href="...">` or `&nbsp;`. Look for fields in `:columns` whose data contains `<` or entities such as `&amp;`.
    - Use a `<b-table-column>` with a slot for links, badges and line breaks. Or add `renderHtml: true` to the column, only for content that you trust or have sanitized.
    - A server now renders `0`, `false`, dates, arrays and objects as the browser does, instead of an empty cell.

## [3.4.0](https://github.com/buefy/buefy/compare/v3.3.3...v3.4.0)

### Features

- [#4519](https://github.com/buefy/buefy/issues/4519) Support the keyboard in `BTable`: sortable headers and the chevrons of row details can be reached with Tab and react to Enter and Space, and have `aria-sort` or `aria-expanded`. Turn off the Tab stop of a header with `tabindex: -1` in `th-attrs`. If your app already sorts with its own `onKeydown` in `th-attrs`, remove it, or the column is sorted twice. A click on such a header or chevron now focuses it instead of the table. Snapshots of tables change.
- [#4599](https://github.com/buefy/buefy/issues/4599) Support the keyboard in `BSteps`: clickable steps and the previous and next buttons can be reached with Tab and react to Enter and Space. The current step has `aria-current`. Snapshots change.
- [#4603](https://github.com/buefy/buefy/issues/4603) Support the keyboard in `BCarousel` and `BCarouselList`: the arrows, and the indicators of `BCarousel`, can be reached with Tab and react to Enter and Space. Name the arrows with the new props `aria-previous-label` and `aria-next-label`, which are empty by default. Snapshots change.
- [#4605](https://github.com/buefy/buefy/issues/4605) Support the keyboard in `BRate`: it is now a slider for screen readers, and the arrow keys, Home and End change the rating. Name it with `aria-label`. Snapshots change.
- [#4597](https://github.com/buefy/buefy/issues/4597) Close a `BTag` with Enter and Space, in addition to Delete and Backspace.

### Fixes

- [#4515](https://github.com/buefy/buefy/issues/4515) Fix apps bundling the whole library when they import a few components. `module` in `package.json` now points to `dist/esm/index.js`, so an app with one `BButton` is about half the size with webpack. **If your app imports from both `buefy` and `buefy/dist/buefy.esm.js`, import everything from `buefy`,** or it gets two copies that don't share options.
- [#4518](https://github.com/buefy/buefy/issues/4518) Require Vue 3.2 or later. Buefy already failed to load with Vue 3.0 and 3.1.
- [#4516](https://github.com/buefy/buefy/issues/4516) Fix `import Buefy from 'buefy'` in Node without a bundler, where `app.use(Buefy)` did nothing.
- [#4549](https://github.com/buefy/buefy/issues/4549) Fix `BTable` with `<b-table-column>` having no header and empty rows in the HTML of a server. Tests that call `shallowMount(BTable)` now need `stubs: { BTableContent: false }`, and `$parent` in a cell has one more component between it and the table.
- [#4517](https://github.com/buefy/buefy/issues/4517) Fix the ids of `BColorpicker` differing between the server and the browser.
- [#4529](https://github.com/buefy/buefy/issues/4529) Fix `BSlider` rendering `NaN%` instead of its value on a server.
- [#4533](https://github.com/buefy/buefy/issues/4533) Fix an open `BDialog` in a template staying on the page after its parent is removed.
- [#4540](https://github.com/buefy/buefy/issues/4540) Fix `BModal`, `BDialog` and `BSidebar` staying visible, or keeping the page locked, when their page is hidden by `<keep-alive>`. They come back with the page. An open `BDropdown` closes.
- [#4542](https://github.com/buefy/buefy/issues/4542) Fix a fixed `BSidebar` that is open from the start not closing on a click outside. **If you use one as a permanent menu,** set `:can-cancel="false"` or `position="static"`.
- [#4534](https://github.com/buefy/buefy/issues/4534) Fix screen readers skipping inline and hovered `BDropdown` menus, including inline pickers. `aria-hidden` now follows whether the menu is visible, so snapshots change.
- [#4545](https://github.com/buefy/buefy/issues/4545) Fix invalid ARIA attributes: `aria-modal` is only set on a `BDropdown` with `aria-role="dialog"` and on a `BDialog` with `aria-modal`. The saturation and lightness handle of `BColorpicker` has a name and a value, and its label "Tranparency" is now "Transparency". Snapshots with a dropdown, dialog or colorpicker change.
- [#4551](https://github.com/buefy/buefy/issues/4551) Fix `BTooltip` closing although the pointer or focus came back before `close-delay` ended, opening when the pointer leaves with `:auto-close="false"`, and opening after a `delay` when the pointer has already left, with a list in `auto-close`.
- [#4553](https://github.com/buefy/buefy/issues/4553) Fix `BUpload` rejecting files for an `accept` with a `+`, such as `image/svg+xml`, or `*/*`. The case of a type no longer matters.
- [#4555](https://github.com/buefy/buefy/issues/4555) Fix `BImage` not trying a new `src` or `srcset` after an earlier one failed, and showing `srcset` instead of `src-fallback`.
- [#4557](https://github.com/buefy/buefy/issues/4557) Fix `BCarousel` losing its position while it has no items, and pausing autoplay for good with `:repeat="false"`. `BCarouselList` now emits the documented `updated:scroll` event, which never fired. With `:repeat="false"`, emptying a `BCarousel` no longer sets `v-model` to 0.
- [#4559](https://github.com/buefy/buefy/issues/4559) Fix `BSlider` emitting `change` when the thumb didn't move, and not emitting it when dragged back to the value of an earlier drag.
- [#4561](https://github.com/buefy/buefy/issues/4561) Fix `BTimepicker` and `BClockpicker` clearing a typed time after midnight in some languages, such as `00.30` in Danish, and reading `0:30 PM` as 00:30 instead of 12:30. In these and in `BDatetimepicker`, `default-minutes` and `default-seconds` no longer replace a chosen 0.
- [#4589](https://github.com/buefy/buefy/issues/4589) Fix `BTimepicker` and `BClockpicker` with `enable-seconds` clearing a typed time without seconds.
- [#4601](https://github.com/buefy/buefy/issues/4601) Fix `BDatetimepicker` swapping the day and the month of typed dates in locales with the day first: `07/06/2020` was saved as 6 July. A date without a time keeps the previous time if the day changes. In these locales, other text whose day and month could be swapped, such as `7/6`, now clears the field. In all locales, so do dates that don't exist, such as `31/06/2020, 10:00`, which was saved as 1 July. In languages that write times with a dot, such as Danish, `1030` now clears `BTimepicker` and `BClockpicker` instead of giving 10:00. In Korean, `2020-12-25 21:30` is no longer saved as 2 December. In locales that write dates like `2020-06-07`, such as Swedish, that text is now a local date instead of midnight UTC, which could be another day.
- [#4608](https://github.com/buefy/buefy/issues/4608) Fix `BDatetimepicker` ignoring midnight when it is typed with another day or chosen in the native picker on phones.
- [#4569](https://github.com/buefy/buefy/issues/4569) Fix `BDatepicker` with `type="month"` and `multiple` not following `v-model`, and showing wrong events when they cover several years. It now emits a new array instead of changing the given one.
- [#4585](https://github.com/buefy/buefy/issues/4585) Fix `BDatepicker` with `range` not moving to the month of a range that the app sets.
- [#4581](https://github.com/buefy/buefy/issues/4581) Fix `BDatepicker` not being reachable by keyboard when only the last day of a month can be selected.
- [#4563](https://github.com/buefy/buefy/issues/4563) Fix `BPagination` not marking the current page when `model-value` is a string.
- [#4565](https://github.com/buefy/buefy/issues/4565) Fix `BAutocomplete` sorting groups named with whole numbers. Groups now keep the order of `data`.
- [#4567](https://github.com/buefy/buefy/issues/4567) Fix pasted tags and the `addTag()` method of `BTaginput` ignoring `maxtags`. With `allow-duplicates`, Enter no longer adds the last free tag twice.
- [#4570](https://github.com/buefy/buefy/issues/4570) Fix `BTabs` and `BSteps` throwing an error when they start without items and `v-model` is a number, and losing the index when all items are replaced.
- [#4573](https://github.com/buefy/buefy/issues/4573) Fix `BNumberinput` throwing an error when `step` is removed.
- [#4595](https://github.com/buefy/buefy/issues/4595) Fix `BNumberinput` treating `null` or an empty text in `min` and `max` as a limit.
- [#4575](https://github.com/buefy/buefy/issues/4575) Fix `BTable` with `sort-multiple` turning dates into text, returning copies of the rows in events, sorting missing values and upper case differently than a single column, and losing the order when `data` changes. Tables sorted by one column can order equal values differently, because these now keep their current order.
- [#4577](https://github.com/buefy/buefy/issues/4577) Fix `BCheckbox` not showing its mark for objects, arrays and dates that equal the value, and with a `Set` as `v-model`. Fix `BCheckboxButton` with a boolean `v-model` being colored when it is off instead of on. `BCheckboxButton` and `BRadioButton` are now colored when their input is checked, so a `BCheckboxButton` with a text `v-model` is no longer colored.
- [#4579](https://github.com/buefy/buefy/issues/4579) Fix `BModal` ignoring changes of `width`.
- [#4583](https://github.com/buefy/buefy/issues/4583) Fix `BNavbarDropdown` with `:close-on-click="false"` opening on a click elsewhere on the page, and with `hoverable` staying open after a click on an item.
- [#4587](https://github.com/buefy/buefy/issues/4587) Fix `BTree` ignoring `filter`. Clicking a node without children no longer emits `expand` and `update:expanded-keys`. With `lazy`, it no longer calls `load` for leaves either.
- [#4591](https://github.com/buefy/buefy/issues/4591) Fix `BColorpicker` leaving out the transparency in its button, ignoring `color-parser` for later values, and not rendering its `header` slot. An object without `alpha` is now opaque, also in `Color.parse()`. Snapshots may change.
- [#4593](https://github.com/buefy/buefy/issues/4593) Fix `BMenuItem` staying active when an item in another submenu is clicked.
- [#4615](https://github.com/buefy/buefy/issues/4615) Fix a closed `BDropdown`, or a closed date, time or color picker, with `append-to-body` blocking clicks at the top of the page.
- [#4622](https://github.com/buefy/buefy/pull/4622) Fix `BDropdown` with `append-to-body-copy-parent` opening away from its trigger when the parent is centered or has padding or margins, and blocking the top of the page. If your app corrected the position with its own CSS, remove that.
- [#4623](https://github.com/buefy/buefy/pull/4623) Fix the type of `$buefy.config`, which was `any`, or an error with `skipLibCheck: false`. TypeScript can now report mistakes in calls on it.
- [#4625](https://github.com/buefy/buefy/pull/4625) Fix the types of `app.use(Buefy)` in TypeScript projects with `moduleResolution` set to `node16` or `nodenext`. There is a new named export `install`, which does the same as `Buefy.install`.
- [#4626](https://github.com/buefy/buefy/pull/4626) Fix an inline `BDropdown`, or an inline date, time or color picker, being invisible with `append-to-body`. Fix `BDropdown`, `BTooltip` and `BAutocomplete` keeping old classes in the body after a change.
- [#4634](https://github.com/buefy/buefy/pull/4634) Fix `BTable` ignoring `default-sort` on a server, when its first columns are added after it is mounted, and with `sort-multiple`. With `sort-multiple` it is now the first column to sort by, unless `sort-multiple-data` or `sort-multiple-key` is set. With both `sort-multiple` and `backend-sorting`, the first click on that column emits the opposite order. Fix `BTable` with the `columns` prop not showing the arrow of the sorted column, and its select on phones being blank after sorting. Snapshots of sorted tables change.
- [#4635](https://github.com/buefy/buefy/pull/4635) Fix `BTable` throwing an error when a column filter changes after `resetMultiSorting()`.
- [#4636](https://github.com/buefy/buefy/pull/4636) Fix `BDatepicker` with `type="month"` not allowing the month of `min-date` when that is not the first day of the month. The value is still the first day of the month, so it can be before `min-date`.
- [#4637](https://github.com/buefy/buefy/pull/4637) Fix `BDatepicker` with `multiple` emitting a date instead of an array when a date is typed or chosen in the native picker on phones, and an error when a day is clicked afterwards. Several dates can be typed with commas between them.
- [#4638](https://github.com/buefy/buefy/pull/4638) Fix `BDatetimepicker`, `BTimepicker` and `BClockpicker` ignoring a typed AM or PM with a 24-hour clock: `9:30 PM` was saved as 09:30, or cleared the field with `enable-seconds`.
- [#4640](https://github.com/buefy/buefy/pull/4640) Fix `BImage` not showing its placeholder again while a new `src` loads. If you use the `placeholder` slot, position its content over the image, or the page moves meanwhile.
- [#4641](https://github.com/buefy/buefy/pull/4641) Fix `BColorpicker` with `mobile-native` showing nothing on phones and tablets, and ignoring `class`, `style`, `id`, listeners and other attributes. `class`, `style` and `id` go to the root element, and the others to the default button or the native input. With the new prop `:compat-fallthrough="false"`, all of them go there. Fix a click on its label closing it at once with `open-on-focus`. It now opens just after it gets the focus, so tests may have to wait.
- [#4642](https://github.com/buefy/buefy/pull/4642) Fix `BSlider` not emitting `change` when pressing the thumb rounds a value that doesn't fit `step`, emitting it for keys and clicks that don't change the value, and emitting values above `max`.
- [#4643](https://github.com/buefy/buefy/pull/4643) Fix `BTree` with `default-expand-all` being collapsed in the HTML of a server, and opening after the page has loaded.
- [#4670](https://github.com/buefy/buefy/pull/4670) Fix a `BLoading` with `can-cancel` closing with Escape while its page is hidden by `<keep-alive>`.

### Chores & Dependency Updates (docs)

- [#4522](https://github.com/buefy/buefy/issues/4522) Explain how to move from `@ntohq/buefy-next` in the migration guide.
- [#4544](https://github.com/buefy/buefy/pull/4544) Replace the outdated warning about script tags in the README with a working example.
- [#4613](https://github.com/buefy/buefy/pull/4613) Fix the links of the docs site doing nothing in tabs that were opened before an update of the site.
- [#4666](https://github.com/buefy/buefy/pull/4666) Remove leftovers of Vue 2 from the component docs, and correct which element gets native listeners.
- [#4667](https://github.com/buefy/buefy/pull/4667) Update the docs of the extensions for Vue 3: the page about breakpoints now shows a small composable, and the one about validation uses VeeValidate 4.
- [#4684](https://github.com/buefy/buefy/pull/4684) Add a page about changing the look of Buefy, with an example and the ready-made looks of `@buefy/themes`.
- [#4694](https://github.com/buefy/buefy/pull/4694) Correct the Sass instructions: install `sass@1`, because Vite 8 doesn't accept Sass 2 yet, and use 1.79.0 or later. Correct variables, default values and examples on the CSS Variables page.
- [#4701](https://github.com/buefy/buefy/pull/4701) Correct the Typography page. The theme generator starts from Bulma's current values and sets a readable text color for each color.
- [#4683](https://github.com/buefy/buefy/pull/4683) Link to the migration guide from the home page.

### Chores & Dependency Updates

- [#4513](https://github.com/buefy/buefy/issues/4513) Test the packed package in small Vite, webpack, Node and TypeScript apps.
- [#4514](https://github.com/buefy/buefy/issues/4514), [#4547](https://github.com/buefy/buefy/issues/4547) Render every component on a server, and hydrate it in a browser.
- [#4078](https://github.com/buefy/buefy/issues/4078), [#4520](https://github.com/buefy/buefy/issues/4520) Test components in a real browser, and check them for accessibility problems with axe.
- [#4678](https://github.com/buefy/buefy/pull/4678), [#4682](https://github.com/buefy/buefy/pull/4682) Add a standard for code comments, and start to apply it.

## [3.3.3](https://github.com/buefy/buefy/compare/v3.3.2...v3.3.3)

### Fixes

- [#4503](https://github.com/buefy/buefy/pull/4503) Fix the right arrow key freezing the page on the last date of a `BDatepicker` with `selectable-dates` and no `max-date`.
- [#4503](https://github.com/buefy/buefy/pull/4503) Fix the arrow keys of `BDatepicker` at the edge of a month: the right arrow on April 30, 2020 went to April 1, 2021 instead of May 1. They also skip months that can't be selected with `type="month"`, and the focus stays where it is when there is nothing further to select.
- [#4501](https://github.com/buefy/buefy/issues/4501) Fix `BToast` and `BSnackbar` in a template not showing again after they were closed with `v-if`, and errors when the elements next to them changed. They now render through a `<Teleport>`, so `$el` is no longer the notice element, and tests that use `shallowMount` need `teleport: false` in `stubs`.
- [#4501](https://github.com/buefy/buefy/issues/4501) Remove a `BToast` or `BSnackbar` in a template together with its parent, such as when the user leaves the page. It used to stay until its time was up, or forever with `indefinite`. It doesn't emit `close` in this case. Notices opened from code are not affected.
- [#4502](https://github.com/buefy/buefy/issues/4502) Fix hydration mismatches for `BTabItem` and `BStepItem` without a `value`. Their `id` and `aria-labelledby` are now added after mount, so they are no longer in the server's HTML.
- [#4506](https://github.com/buefy/buefy/pull/4506) Fix `BTabs` and `BSteps` opening the wrong item when `v-model` starts as `undefined` or `null` and the items have no `value`. `update:modelValue` now emits the index of such an item instead of an internal number.
- [#4506](https://github.com/buefy/buefy/pull/4506) Fix the buttons of `BTabs` and `BSteps` keeping their old order when a `v-for` list is reordered. `order` is now only needed to show the items in a different order than in the template.

## [3.3.2](https://github.com/buefy/buefy/compare/v3.3.1...v3.3.2)

### Fixes

- [#4496](https://github.com/buefy/buefy/pull/4496) Fix `BDatetimepicker` ignoring AM and PM in typed dates: `1/2/2024, 9:45 PM` was read as 9:45 AM, and `12:20 AM` as 12:20 PM.
- [#4496](https://github.com/buefy/buefy/pull/4496) Fix `BTimepicker` and `BClockpicker` clearing typed 12-hour times in languages that write AM or PM before the time, such as Japanese, Chinese and Korean.
- [#4496](https://github.com/buefy/buefy/pull/4496) Accept AM and PM before or after a typed time, in any case, and with or without dots and spaces, such as `p.m.`.
- [#4496](https://github.com/buefy/buefy/pull/4496) Fix `BDatetimepicker` throwing an error for typed dates in languages whose format has brackets, such as Basque.
- [#4497](https://github.com/buefy/buefy/pull/4497) Fix `BDropdownItem` not reacting to the keyboard. Enter and Space now select the item, and the focus returns to the trigger when the menu closes.
- [#4497](https://github.com/buefy/buefy/pull/4497) Fix `BDropdown` not opening with Enter or Space when its trigger isn't a button.

## [3.3.1](https://github.com/buefy/buefy/compare/v3.3.0...v3.3.1)

### Fixes

- [#4493](https://github.com/buefy/buefy/pull/4493) Fix the checkboxes of `BTree` doing nothing when clicked. Enter and Space on a checkbox now only affect its own node.
- [#4493](https://github.com/buefy/buefy/pull/4493) Fix the left and right arrow keys not expanding or collapsing `BTree` nodes with numeric ids.
- [#4493](https://github.com/buefy/buefy/pull/4493) Fix the mobile sort menu of `BTable` sorting by the wrong column when a column that isn't sortable comes before the chosen one.
- [#4493](https://github.com/buefy/buefy/pull/4493) Fix typed times in `BTimepicker` and `BClockpicker` with the 12-hour format: `12:30 AM` was read as 12:30 PM, and `9:00 am` in lowercase as 9 PM. A time without AM or PM, such as `9:00`, is now always read as written; on the full hour it used to be PM. A narrow no-break space before AM or PM is accepted too.
- [#4493](https://github.com/buefy/buefy/pull/4493) Fix the hue slider of `BColorpicker` with `representation="square"` ignoring the keyboard and not telling screen readers its value.
- [#4493](https://github.com/buefy/buefy/pull/4493) Fix the keyboard steps of `BColorpicker`: the left and down arrow keys now move the transparency by 1% instead of 0.01%, and Page Down goes to the previous step for the hue and the transparency. The hue is no longer negative while dragging.
- [#4493](https://github.com/buefy/buefy/pull/4493) Fix `Color` changing the saturation when `lightness` is set, and giving a wrong color or an error for numbers, separate channels and strings such as `0x336699`.

### Others

- [#4494](https://github.com/buefy/buefy/pull/4494) Cover the pickers, `BTabs`, `BTree`, `BTag` and the mobile sort menu of `BTable` with unit tests.

## [3.3.0](https://github.com/buefy/buefy/compare/v3.2.0...v3.3.0)

### Features

- [#4487](https://github.com/buefy/buefy/pull/4487), [#4488](https://github.com/buefy/buefy/pull/4488), [#4491](https://github.com/buefy/buefy/pull/4491), [#4492](https://github.com/buefy/buefy/pull/4492) Add `BThemeSwitcher`, a control to choose a Bulma theme: light, dark, the one of the operating system, or your own named themes. It can look like a row of icons, a dropdown, buttons, a radio list, a toggle or a single button, or use your own control through its default slot. It remembers the choice in `localStorage`, and works with or without `v-model`. Icons can come from any icon pack or from the `icon` slot. The new option `defaultThemeSwitcherThemes` sets the themes for the whole app, and the `defaultThemeSwitcher*Label` options the labels of the built-in ones. The new icon aliases are `themeLight`, `themeDark`, `themeSystem` and `themeCustom`.
- [#3037](https://github.com/buefy/buefy/issues/3037) Add the positions `is-auto-right` and `is-auto-left` to `BDropdown`, `BDatepicker`, `BDatetimepicker`, `BTimepicker`, `BClockpicker` and `BColorpicker`. They open the dropdown upward when it doesn't fit below and there is more room above.
- [#4381](https://github.com/buefy/buefy/issues/4381) Export a type for the props of every component, such as `BTableProps` and `BTreeProps`, the `ComponentProps` helper, and the types for the data of `BTree`.

### Fixes

- [#4285](https://github.com/buefy/buefy/issues/4285) Fix a `BDatepicker` without a value opening on a month with no selectable dates. It now opens on the nearest month allowed by `min-date` and `max-date`, also after a limit changes or the value is cleared.
- [#4491](https://github.com/buefy/buefy/pull/4491) Fix `BIcon` showing an empty icon for `iconAliases` of `type: 'css'`. The built-in icons can now be replaced with those of an icon pack, such as Font Awesome.

### Chores & Dependency Updates (docs)

- [#4486](https://github.com/buefy/buefy/pull/4486), [#4491](https://github.com/buefy/buefy/pull/4491) Add a "Match system" option and the themes Ocean and Night to the theme switcher of the docs site.
- [#4492](https://github.com/buefy/buefy/pull/4492) Rewrite the Theme Switching guide around `BThemeSwitcher` and Bulma's themes, with a section for Nuxt.
- [#4491](https://github.com/buefy/buefy/pull/4491) Include the styles of the named themes in the StackBlitz projects that use them.

## [3.2.0](https://github.com/buefy/buefy/compare/v3.1.1...v3.2.0)

### Features

- [#4475](https://github.com/buefy/buefy/pull/4475) Add the global options `defaultPaginationAriaLabel`, `defaultPaginationAriaNextLabel` and `defaultPaginationAriaPreviousLabel`, which name `BPagination` and its icon-only buttons for screen readers. They are empty by default, so set them in the language of your app. `BPagination` also gets an `aria-label` prop, and `BTable` an `aria-pagination-label` prop.

### Fixes

- [#4398](https://github.com/buefy/buefy/issues/4398) Fix programmatic dialogs (`$buefy.dialog` / `DialogProgrammatic`) leaking their Vue app and a `document` `keyup` listener after confirm, alert OK or `close()`; only cancel used to unmount them. `BDialog` now emits `close` whenever it closes, like `BModal`. Cancelling a programmatic dialog now plays its closing animation instead of removing it instantly, and repeated confirm/cancel clicks while it closes are ignored.
- [#4159](https://github.com/buefy/buefy/issues/4159) Fix `BField` `label-for` not labelling Buefy form controls: a control's `id` now goes on the native input when the field's `label-for` targets it. CSS or tests that found the wrapper by that `id` need updating. With `compat-fallthrough` set to `false`, `class`, `style` and `id` on `BNumberinput`, `BAutocomplete`, `BTaginput`, `BDatepicker`, `BTimepicker` and `BClockpicker` now also reach the native input instead of its wrapper.
- [#4120](https://github.com/buefy/buefy/issues/4120) Fix a `required` `BSelect` counting as valid while it shows its placeholder. Forms that used to submit in that state are now blocked by HTML5 validation.
- [#4031](https://github.com/buefy/buefy/issues/4031) Fix a horizontal `BField` with `grouped`, `group-multiline` or addons still showing its HTML5 validation error after the value is corrected.
- [#4107](https://github.com/buefy/buefy/issues/4107) Fix a horizontal `BField` ignoring its `message` slot.
- [#4125](https://github.com/buefy/buefy/issues/4125) Fix `BButton` replacing a custom `tag` with `<button>` when `disabled` is `null`, and rendering `disabled="false"` on links, which made them look disabled.
- [#4385](https://github.com/buefy/buefy/issues/4385) Fix the `BCheckbox` checkmark being hard to see for the `is-white`, `is-black`, `is-light` and `is-dark` types.
- [#4116](https://github.com/buefy/buefy/issues/4116) Fix a `value` attribute on `BDatepicker`, `BTimepicker` or `BClockpicker` replacing the formatted text in the input. It is no longer forwarded; use `v-model`.
- [#4105](https://github.com/buefy/buefy/issues/4105), [#4104](https://github.com/buefy/buefy/issues/4104) Fix `BColorpicker` `open-on-focus`, which had no effect; keyboard and programmatic focus now open the picker. `close-on-click` never had an effect either and is now documented as deprecated.
- [#4378](https://github.com/buefy/buefy/issues/4378) Fix `BTaginput` with `allow-duplicates` adding a tag twice when Tab confirms it.
- [#4097](https://github.com/buefy/buefy/issues/4097) Fix `BTaginput` with `autocomplete` and `allow-new` adding both the typed text and the highlighted option when a confirm key is pressed.
- [#4123](https://github.com/buefy/buefy/issues/4123) Fix `BTaginput` tags showing a "false" tooltip when `ellipsis` is off.
- [#4098](https://github.com/buefy/buefy/issues/4098) Fix `BAutocomplete` not highlighting the option selected with the arrow keys when `data` holds non-reactive objects, such as from a `computed`.
- [#4401](https://github.com/buefy/buefy/issues/4401), [#4413](https://github.com/buefy/buefy/issues/4413) Fix `BAutocomplete` when `append-to-body` or `dropdown-position` changes after mount: `window` listeners are now added and removed to match, and the dropdown no longer disappears when `append-to-body` is turned off.
- [#4274](https://github.com/buefy/buefy/issues/4274) Fix a `BModal` reopened while it is still closing being removed and leaving the page locked. `after-leave` now fires once per close instead of twice.
- [#4407](https://github.com/buefy/buefy/issues/4407), [#4403](https://github.com/buefy/buefy/issues/4403) Fix the page scrolling behind an open `BModal`, `BSidebar` or `BDropdown` when another overlay on top of it closes or a closed one is unmounted.
- [#4403](https://github.com/buefy/buefy/issues/4403) Fix `BNavbar` leaving classes on `<body>` after unmount, and not updating them when `fixed-bottom` or `spaced` changes.
- [#4416](https://github.com/buefy/buefy/issues/4416) Fix `BDialog` throwing when closed right after it is opened, and emit the documented `update:modelValue`, `after-enter`, `before-leave` and `after-leave` events.
- [#4397](https://github.com/buefy/buefy/issues/4397) Fix `trap-focus` ignoring changes after mount, and never trapping focus when the content is rendered later. Affects `BModal`, `BDialog`, `BDropdown` and the pickers built on it.
- [#4103](https://github.com/buefy/buefy/issues/4103), [#3846](https://github.com/buefy/buefy/issues/3846) Fix memory leaks in the internal click-outside and trap-focus directives, which kept unmounted elements and their listeners.
- [#4399](https://github.com/buefy/buefy/issues/4399), [#4415](https://github.com/buefy/buefy/issues/4415) Fix the progress bar of `BMessage` and `BNotification`: it now also counts down when the message is open from the start, stays empty at 0 instead of refilling, and works with several messages at once. Timers are cleared on unmount, and `$buefy.globalNoticeInterval` is deprecated and unused.
- [#4404](https://github.com/buefy/buefy/issues/4404) Fix toasts, snackbars and notifications that are replaced by a queued one never calling `onClose` or being unmounted, and remove empty `.notices` containers. Also fix `BSidebar` hover timers stacking up with `delay`.
- [#4404](https://github.com/buefy/buefy/issues/4404) Fix `BTooltip`, `BPagination` and `BTable` search timers still running after unmount, and `BTooltip` `delay` scheduling more than one opening.
- [#4400](https://github.com/buefy/buefy/issues/4400), [#4414](https://github.com/buefy/buefy/issues/4414) Fix `BCarouselList` with `as-indicator`: clicks work without `has-drag`, presses longer than 2 seconds are ignored, a cancelled touch ends the drag, and drag listeners no longer stay on `window`.
- [#4402](https://github.com/buefy/buefy/issues/4402) Fix components leaving elements, listeners, timers or a scroll lock behind when they are unmounted in the same update that renders them (Vue 3.4). Affects `BAutocomplete`, `BTaginput`, `BTable`, `BModal`, `BSidebar`, `BTooltip`, `BImage`, `BNavbarItem`, `BMenuItem`, `BTree`, `BColorpicker`, and carousel, tab and step items.
- [#4099](https://github.com/buefy/buefy/issues/4099) Bind `BTable` touch handlers only when rows or columns are draggable. This makes touch scrolling smoother and removes Chrome's non-passive listener warnings for other tables.
- [#4110](https://github.com/buefy/buefy/issues/4110), [#4117](https://github.com/buefy/buefy/issues/4117) Fix `@click` on `BMessage` never firing. On `BMessage` and `BNotification`, `@click` is now a native listener on the root element, so handlers receive the `MouseEvent`; `BNotification` used to call them without an argument. Because `click` is no longer a declared event, projects using `strictTemplates` get a type error for `@click` on these components.
- [#4059](https://github.com/buefy/buefy/issues/4059) Fix the icon missing from `BNotification`, `BMessage`, `BDialog` and the `BInput` status icon when the type combines a color with a modifier, such as `is-danger is-light`.
- [#4063](https://github.com/buefy/buefy/issues/4063) Fix `BTaginput` dropping the typed text on a click outside when no option matches and `autocomplete`, `allow-new`, `keep-first` and `select-on-click-outside` are set. The text is now added as a tag.
- [#4454](https://github.com/buefy/buefy/pull/4454) Fix translucent colors that browsers ignored because of invalid CSS. **This changes how some components look:** focus rings (table, colorpicker), focus glows (switch, colored radio), shadows (toast, snackbar, table card rows), carousel overlay and indicator backgrounds, and the lighter placeholder color of `BSelect` are visible again. Hovering a switch now fades its background. These styles need a browser that supports `color-mix()`.
- [#4122](https://github.com/buefy/buefy/issues/4122) Fix dragging a `BCarouselList` also clicking the item under the pointer when the mouse is released. A press that moves 10 pixels or less still counts as a click.
- [#4041](https://github.com/buefy/buefy/issues/4041) Fix the `position` of a `BDropdown` also moving the menus of dropdowns nested inside it, such as a `BDatepicker` with its own `position`.
- [#4047](https://github.com/buefy/buefy/issues/4047) Fix `BDatepicker` with `type="month"` setting its value to `null` when a month is picked in the native mobile picker. The value is now the first day of that month.
- [#4275](https://github.com/buefy/buefy/issues/4275) Fix input icons, and the search row of sticky columns, showing over the header of a `BTable` with `sticky-header`. Icons no longer show over sticky columns either. Sticky cells now use a `z-index` of 6 to 8 instead of 1 to 3.
- [#3873](https://github.com/buefy/buefy/issues/3873) Fix clickable icons of `BInput`, including the clear icon of `BAutocomplete` and `password-reveal`, taking the focus from the input and firing `blur` and `focus`. Clearing a `BAutocomplete` now also closes its list, unless `open-on-focus` is set.
- Fix dragging a `BCarouselList` by touch, which lagged or did not move the slides in Chromium because the browser treated it as panning the page. Vertical scrolling and pinch zoom still work over the list.
- [#3972](https://github.com/buefy/buefy/issues/3972) Fix `BTooltip` with `append-to-body` inside a scrolling container, such as a `BTable` with `sticky-header`. The tooltip now follows its trigger when the container scrolls, and is hidden while the trigger is scrolled out of view, so it no longer makes the page taller.
- [#4474](https://github.com/buefy/buefy/pull/4474) Fix `BTabs` announcing an extra, unnamed navigation landmark to screen readers. The `<nav>` around the tab list now has `role="presentation"`, so snapshots, and tests that find tabs by their `navigation` role, need updating.

### Chores & Dependency Updates (docs)

- [#4481](https://github.com/buefy/buefy/pull/4481) Explain the npm tags `latest` and `stable` on the installation page and in the README.
- [#4478](https://github.com/buefy/buefy/pull/4478) Announce the 2027 developer survey in a dismissible bar above the navigation and in the footer, until January 31, 2027.
- [#4473](https://github.com/buefy/buefy/pull/4473), [#4476](https://github.com/buefy/buefy/pull/4476) List sponsors, backers and one-time contributors from Open Collective on the sponsors page. The list is read when the site is built, and refreshed about every two weeks.
- [#4466](https://github.com/buefy/buefy/pull/4466), [#4472](https://github.com/buefy/buefy/pull/4472) Load ads only after the visitor allows them, and describe ads, stored data and analytics in the privacy policy, which is still a draft.
- [#4469](https://github.com/buefy/buefy/pull/4469), [#4471](https://github.com/buefy/buefy/pull/4471), [#4474](https://github.com/buefy/buefy/pull/4474) Improve the accessibility of the docs site: skip links, named navigation areas, heading order and text contrast.
- [#4465](https://github.com/buefy/buefy/pull/4465), [#4467](https://github.com/buefy/buefy/pull/4467), [#4468](https://github.com/buefy/buefy/pull/4468), [#4470](https://github.com/buefy/buefy/pull/4470) Remove dead and hijacked Expo links, add security headers, correct size, sponsor and support claims, and add the font licences.

### Chores & Dependency Updates

- [#4463](https://github.com/buefy/buefy/pull/4463), [#4479](https://github.com/buefy/buefy/pull/4479) Add the npm tag `stable` for the newest release that has proven itself. A maintainer moves it by hand; `latest` stays the newest release.
- [#4394](https://github.com/buefy/buefy/pull/4394) Regenerate `mcp.txt` with every component, add `mcp-examples.json` with the docs examples, and check in CI that both are current.
- [#4437](https://github.com/buefy/buefy/pull/4437), [#4443](https://github.com/buefy/buefy/pull/4443), [#4453](https://github.com/buefy/buefy/pull/4453) Report test coverage and bundle size to Codecov, and move the macOS tests to a weekly workflow.
- [#4445](https://github.com/buefy/buefy/pull/4445), [#4446](https://github.com/buefy/buefy/pull/4446) Remove unused dev dependencies and the unused husky and lint-staged setup.

## [3.1.1](https://github.com/buefy/buefy/compare/v3.1.0...v3.1.1)

### Fixes

- [#4384](https://github.com/buefy/buefy/pull/4384) Fix `BTimepicker` and `BClockpicker` leaking their document `keyup` listener after unmount: the cleanup hook was misnamed `beforeUnmounted` and never ran.
- [#4383](https://github.com/buefy/buefy/pull/4383) Fix `BColorpicker` still emitting color updates from an open picker after `disabled` is set; disabling now closes the picker and disables its controls.
- [#4382](https://github.com/buefy/buefy/pull/4382) Fix `BAutocomplete` selecting a suggestion from the open dropdown after the input became disabled.
- [#4380](https://github.com/buefy/buefy/pull/4380) Fix `BDropdown` with `append-to-body` throwing or leaving an orphaned element in `<body>` when it is unmounted in the same flush that rendered it.
- [#4395](https://github.com/buefy/buefy/pull/4395) Fix `BAutocomplete` throwing `ReferenceError: document is not defined` from its dropdown viewport check when no DOM is available (SSR or torn-down test environments); `calcDropdownInViewportVertical()` now returns a promise.
- Fix `BTable` re-emitting `select` when the already-selected row is clicked, and arrow-key navigation in paginated tables jumping to the first row, when `selected` is the raw row object while the table holds reactive proxies; `BAutocomplete` keyboard hover tracking had the same identity issue. Rows are now compared with `toRaw`.
- Fix polynomial-time regular expressions (ReDoS) in the color parser for `rgb()`/`rgba()` strings and in the group-name parsing used by `BDatepicker`, `BDatetimepicker` and `BTimepicker` date/time formats. Matching behavior is unchanged.

### Chores & Dependency Updates (docs)

- [#4377](https://github.com/buefy/buefy/issues/4377) Replace the TMDB-backed Autocomplete and Table async examples with Buefy's public mock API (`https://buefy.org/api/v1/throwbacks.json`, fictional sample data), removing a hardcoded API key flagged by security scanners; the examples now also work in StackBlitz.
- Fix a mistyped `picsum.photos` URL in the Carousel example and docs links pointing at the removed `dev` branch.
- Fix the `BTable` searchable example using a non-existent `column.id` as its `v-for` key, and tighten types in the `BTaginput` selected-tags and Cleave.js format examples for vue-tsc 3.
- Bump `axios` to `^1.20.0`, `vite` to `^6.4.6` and `npm-run-all2` to `^9.1.0`.
- Strip HTML from route subtitles, search results and customizer labels with a shared helper that repeats until no tags remain, so nested fragments cannot reassemble into a tag.

### Chores & Dependency Updates

- Resolve open Dependabot security alerts by raising npm `overrides` for `cross-spawn`, `shell-quote`, `fast-uri`, `follow-redirects` and `js-yaml`, adding overrides for `source-map-js`, `browserslist`, `baseline-browser-mapping`, `terser`, `serialize-javascript`, `brace-expansion` and `ws`, and scoping `minimatch` `^11` / `glob` `^14` to `@microsoft/api-extractor`, `js-beautify` and `rimraf`. `vue` stays pinned at `3.4.13` for every workspace.
- Migrate linting to ESLint 10 flat config (`eslint.config.mjs`) with `@vue/eslint-config-typescript`, `eslint-plugin-vue` 10 and `@vitest/eslint-plugin`, replacing `eslint-config-standard`. Add a Prettier config for formatting; stale `eslint-disable` comments are now reported as errors.
- Upgrade TypeScript to 6.0, `vue-tsc` to 3, `@vue/tsconfig` to 0.9, `@vue/test-utils` to 2.6, `vitest` to `^4.1.12` and `@microsoft/api-extractor` to `^7.60.2`. The generated `buefy.d.ts` is restructured by vue-tsc 3, but the exported names and component prop types are unchanged.
- Require Node.js `^22.22.2 || ^24.15.0 || >=26.0.0` to match the locked tooling (Node 20 reached end-of-life in April 2026) and drop Node 20 from the CI matrix.
- Drop `clean-css-cli` and `copyfiles`, the last users of vulnerable `glob` 7: CSS is minified by `build/minify-css.mjs` using `clean-css` with the same options (byte-identical output), and the docs build copies `netlify.toml` with Node directly.
- Restrict the `verify` workflow `GITHUB_TOKEN` to `contents: read`.
- Format the whole repository with Prettier (single quotes, no semicolons, trailing commas, `printWidth` 100; double quotes in SCSS per the Sass styleguide), check formatting in CI with a new `format` job, make `lint:fix` also run Prettier, and add `.gitattributes` to keep LF line endings. Compiled output is unchanged.
- Regenerate `mcp.txt` (it was missing `BBadge` and still reported version 3.0.7) and add `.git-blame-ignore-revs` so `git blame` skips the Prettier reformat.
- Regenerate `package-lock.json`.

## [3.1.0](https://github.com/buefy/buefy/compare/v3.0.11...v3.1.0)

### Features

- [#4370](https://github.com/buefy/buefy/pull/4370) [#4368](https://github.com/buefy/buefy/issues/4368) Add new `BBadge` component for rendering overlay badges (`value`, `type`, `size`, `rounded`, `position`, `dot`, `max`, `visible`, `tag` props, with max-value truncation), including docs, examples, and unit tests.

### Fixes

- [#4297](https://github.com/buefy/buefy/issues/4297) Fix Vue compat mode stripping event listeners from `$attrs` by setting `compatConfig: { INSTANCE_LISTENERS: false }` across affected components (`Autocomplete`, `Breadcrumb`, `Button`, `Clockpicker`, `Datepicker`, `Datetimepicker`, `Input`, `Menu`, `Navbar`, `Notification`, `Numberinput`, `Pagination`, `Select`, `Slider`, `Table`, `Taginput`, `Timepicker`, `Upload`), restoring `v-bind` listener fallthrough.
- [#4371](https://github.com/buefy/buefy/issues/4371) Fix `BAutocomplete` viewport detection incorrectly accessing `window`/`document` during SSR-safe evaluation, and add negative horizontal spacing for `BCheckbox`/`BRadio` icons in icon-first button layouts.
- [#4367](https://github.com/buefy/buefy/pull/4367) Fix `BUpload` missing hover and drag-over background styles.
- Fix `BTable` sticky column styles not being applied to subheader cells, causing misalignment when subheadings are rendered.
- Fix `BDatepicker` today-marker border using the wrong primary color variable format, causing it to not resolve correctly across themes.

### Chores & Dependency Updates (docs)

- Update the docs sidebar hover color to use the primary color variable for consistency with the active state.
- Clarify README developer release instructions to reference the `main` branch and note that developer releases publish automatically on every commit to `main`.
- Fix the README banner image URL, which still pointed at the old `master` branch asset location.

### Chores & Dependency Updates

- Split repo guidance from the root `CLAUDE.md` into `packages/buefy/CLAUDE.md` and `packages/docs/CLAUDE.md` for package-scoped conventions.

## [3.0.11](https://github.com/buefy/buefy/compare/v3.0.10...v3.0.11)

### Enhancements

- [#4361](https://github.com/buefy/buefy/pull/4361) Prevent overlapping stacked sticky `BTable` columns by computing cumulative `left` offsets, and add a `$table-checkbox-cell-width` SCSS variable (exposed as `--bulma-table-checkbox-cell-width`) instead of a hardcoded 40px checkbox column width.
- [#4295](https://github.com/buefy/buefy/issues/4295) Add ARIA `listbox`/`option` support to `BDropdown`/`BDropdownItem` via `aria-role="listbox"` and `aria-role="option"`, so a dropdown can act as an accessible select replacement, with `aria-selected` exposed on active items.

### Fixes

- [#4264](https://github.com/buefy/buefy/issues/4264) Fix `BDatepicker` range boundary detection to compare dates without time components, so boundaries with time no longer incorrectly count as "within" the range.
- [#4106](https://github.com/buefy/buefy/issues/4106) [#3170](https://github.com/buefy/buefy/issues/3170) Fix `BNumberinput` stripping the minus sign while typing a negative decimal (e.g. `-0.5`) by preserving the raw `-0` input state.
- [#2850](https://github.com/buefy/buefy/issues/2850) Fix `BTable` sortable columns hiding the sort icon when using a custom header slot.
- [#4039](https://github.com/buefy/buefy/issues/4039) Fix `BDatetimepicker` not forwarding native attributes (e.g. `id`, `name`) to the underlying input.
- [#4345](https://github.com/buefy/buefy/issues/4345) Fix `BTable` treating integer cell values as exact-match only regardless of the column's `numeric` flag, which blocked substring/regex filtering on non-numeric integer columns.

### Refactors

- Convert `FormElementMixin` into a generic factory (`useFormElementMixin<T>()`) built on a shared singleton, so host components (`Autocomplete`, `Datepicker`, `Input`, `Numberinput`, `Select`, `Taginput`, `Upload`) can narrow `getElement()`/`focus()` element types without breaking mixin/component identity relied on by tests. No runtime behavior change intended.

### Chores & Dependency Updates (docs)

- Add a full-page layout example combining `BContainer`, `BHero`, `BSection`, `BFooter`, `BLevel`, `BMedia`, `BGrid`/`BColumn`, `BBox`, `BContent`, `BCard`, `BImage`, `BPanel`, and `BTitle` to the Layout docs page.
- Add `BTree` to the homepage components list.
- Migrate installation usage examples to Vue 3 `createApp`/`app.use` and update the CDN snippet to use `ConfigProgrammatic` on the global `Buefy` object.
- Clarify in the Sass docs that Buefy-specific variables (`$speed-slow`, `$speed-slower`) are set via the `buefy/src/scss/buefy` `@use`, not `bulma/sass`.
- Add a Copy button and clipboard support to the theme preview's generated CSS output.
- Refactor the docs' code-highlighting directive into a reusable function and fix stale highlighting after reactive text updates.

### Chores & Dependency Updates

- Bump the `npm_deploy` workflow to Node 22.x and sync lockfile version entries.

## [3.0.10](https://github.com/buefy/buefy/compare/v3.0.9...v3.0.10)

### Refactors

- Major refactor of `BTable` to remove the "god component" pattern: table responsibilities were extracted from `Table.vue` into focused mixins (`TableCheckableMixin`, `TableDetailMixin`, `TableDragMixin`, `TableFilterMixin`, `TableSortMixin`) and shared `tableColumnHelpers`, with comprehensive unit tests added for each. Behavior is intended to be unchanged, but given the scope of this refactor please report any regressions.

### Fixes

- [#4130](https://github.com/buefy/buefy/issues/4130) [#4129](https://github.com/buefy/buefy/issues/4129) Fix `BTooltip` `appendToBody` lifecycle handling — listeners and observers are now set up/torn down safely, preventing errors when toggling `appendToBody` and opening the tooltip.
- [#4264](https://github.com/buefy/buefy/issues/4264) Fix `BTag` close button ignoring `close-type` color modifiers.

### Chores & Dependency Updates

- Add TypeScript types to `BTable` example handlers in the documentation.
- Flag the `BTable` documentation page as recently refactored, with a warning notice and a link to report regressions.

## [3.0.9](https://github.com/buefy/buefy/compare/v3.0.8...v3.0.9)

### Features

- Add new `BTree` component for rendering hierarchical data with checkbox selection support.

### Fixes

- Fix `BTabs`, `BSteps`, and `BCarousel` tab ordering when items are inserted dynamically (e.g. via `v-for` splice after mount). Tabs now sort by DOM position instead of registration order.
- [#4299](https://github.com/buefy/buefy/issues/4299) Fix `BField` `hasAddons` not detecting multiple slot children when they are rendered via `v-for` (Vue wraps them in a Fragment VNode).
- Fix `BSteps` mobile breakpoint to use the SCSS variable instead of a hardcoded pixel value.
- Fix form element `iconSize` not returning a value for `is-medium` fields, causing icons to be incorrectly sized.

### Chores & Dependency Updates

- Resolve security vulnerabilities in dependencies.
- Bump `rimraf` to v6 to fix a build crash caused by `brace-expansion`'s missing default export.

## [3.0.8](https://github.com/buefy/buefy/compare/v3.0.7...v3.0.8)

### Fixes

- [#4307](https://github.com/buefy/buefy/pull/4307) Fix programmatic Modal unmounting before leave transition completes by using the `after-leave` hook instead of `setTimeout`.

## [3.0.7](https://github.com/buefy/buefy/compare/v3.0.6...v3.0.7)

### Chores & Dependency Updates

- Resolve 15 Dependabot security alerts by updating `axios` (^1.15.2), `@babel/preset-env` (^7.29.5), and adding overrides for `fast-uri` (^3.1.2), `follow-redirects` (^1.16.0), and `postcss` (^8.5.10).
- Add `workflow_dispatch` trigger to npm publish workflow.

## [3.0.6](https://github.com/buefy/buefy/compare/v3.0.5...v3.0.6)

### Features

- [#4329](https://github.com/buefy/buefy/pull/4329) Add icon alias system and inline SVG checkmarks for Checkbox component.

### Fixes (docs)

- [#4324](https://github.com/buefy/buefy/pull/4324) Adjust links and spacings on the homepage.

## [3.0.5](https://github.com/buefy/buefy/compare/v3.0.4...v3.0.5)

### Fixes

- [#4315](https://github.com/buefy/buefy/pull/4315) Fixed desktop scrolling issues on mobile-sized viewports.
- [#4314](https://github.com/buefy/buefy/pull/4314) Checkbox SVG now uses concrete colors for consistent rendering.
- [#4313](https://github.com/buefy/buefy/pull/4313) Ensure Carousel list includes the `.carousel` class.

### Enhancements

- [#4308](https://github.com/buefy/buefy/pull/4308) Modernize docs sidebar, pager, and icons.
- [#4317](https://github.com/buefy/buefy/pull/4317) Update CDN links and usage examples in the documentation.

### Chores & Dependency Updates

- [#4318](https://github.com/buefy/buefy/pull/4318) Add documentation impact assessment rules to contribution guidance.
- [#4319](https://github.com/buefy/buefy/pull/4319) Address npm audit vulnerabilities.
- [#4316](https://github.com/buefy/buefy/pull/4316) Bump dependencies: `lodash`, `flatted`, `picomatch`, `rollup`, `immutable`, `minimatch`.

### New Contributors

- @EduardFoch made their first contribution in [#4313](https://github.com/buefy/buefy/pull/4313)

## [3.0.4](https://github.com/buefy/buefy/pull/4290)

### Fixes

- [#4277](https://github.com/buefy/buefy/pull/4277) Fixed dropdown style for link-based items.
- [#4280](https://github.com/buefy/buefy/pull/4280) Fixed missing background color in Datepicker.
- [#4283](https://github.com/buefy/buefy/pull/4283) Added missing reference to Table component.

### Enhancements

- [#4261](https://github.com/buefy/buefy/pull/4261) Updated and expanded documentation as part of the revamp.
- [#4287](https://github.com/buefy/buefy/pull/4287) Enhanced RTL support for Checkbox, Radio, Switch, and Form Field components.
- [#4267](https://github.com/buefy/buefy/pull/4267) Added support for custom class props across components.

### Chores & Dependency Updates

- [#4268](https://github.com/buefy/buefy/pull/4268) Bumped Vite from 6.3.6 to 6.4.1.
- [#4273](https://github.com/buefy/buefy/pull/4273) Bumped js-yaml from 4.1.0 to 4.1.1.
- [#4279](https://github.com/buefy/buefy/pull/4279) Upgraded various project dependencies.
- [#4281](https://github.com/buefy/buefy/pull/4281) Bumped shelljs and pre-commit versions.

## [3.0.3](https://github.com/buefy/buefy/pull/4256)

### Fixes

- [#4228](https://github.com/buefy/buefy/pull/4228) Fixed dropdown style inconsistencies.
- [#4253](https://github.com/buefy/buefy/pull/4253) Added `use[Component]()` functions and improved documentation (@ElteHupkes).
- [#4254](https://github.com/buefy/buefy/pull/4254) Updated ad components to match Buefy theme.

### Fixes (docs)

- [#4254](https://github.com/buefy/buefy/pull/4254) Fixed CarbonAds code and themed it around buefy's theme.
- [#4255](https://github.com/buefy/buefy/pull/4255) Fixed broken dev script in documentation - `npm run dev` stopped working.

### Chores (docs)

- [#4249](https://github.com/buefy/buefy/pull/4249) Bumped `vite` from 6.3.5 to 6.3.6.

## [3.0.2](https://github.com/buefy/buefy/pull/4243)

### Fixes

- [#4238](https://github.com/buefy/buefy/pull/4238) Updated navbar icon colors and fixed NavBurger rendering.
- [#4229](https://github.com/buefy/buefy/pull/4229) Bubble up mouse events from `b-table` rows for better interactivity (@kikuomax).
- [#4236](https://github.com/buefy/buefy/pull/4236) Augmented `Using Vue` docs and examples for clarity (@ElteHupkes).
- [#4235](https://github.com/buefy/buefy/pull/4235) Extended Buefy CSS output to include built versions for CDN and static use.
- [#4237](https://github.com/buefy/buefy/pull/4237) Updated internal CSS path references for consistency.

### Fixes (docs)

- [#4227](https://github.com/buefy/buefy/pull/4227) Updated StackBlitz integration to reflect latest component usage and styling.

## [3.0.1](https://github.com/buefy/buefy/pull/4224)

### Fixes

- [#4211](https://github.com/buefy/buefy/pull/4211) Restored autocomplete arrow key hover styles.
- [#4205](https://github.com/buefy/buefy/pull/4205) Removed old modal style for closing "x" (now fixed in Bulma v1).
- [#4204](https://github.com/buefy/buefy/pull/4204) Added missing span to NavBurger.
- [#4210](https://github.com/buefy/buefy/pull/4210) chore(lib): use `@forward` in Buefy main Sass file to allow custom Sass variables.

### Fixes (docs)

- [#4202](https://github.com/buefy/buefy/pull/4202) Updated the Buefy footer.

## [3.0.0](https://github.com/buefy/buefy/pull/4199)

### Breaking Changes

- Migrated entire codebase to **Bulma v1.0.3** for modernized styling and layout.
- Deprecated Sass global built-in functions; replaced with modern equivalents.
- Removed legacy `bulmacssvars` and outdated style references.
- Replaced all `value` props with `modelValue` across components to align with Vue 3 standards.
- Programmatically mounted components (e.g., `Modal`, `Dialog`, `Snackbar`) now require standalone Vue apps and cannot use plugins.
- `StepItem`, `CarouselItem`, and `TabItem` now require explicit `order` props to maintain consistent rendering order.

### New Features

- Introduced a **new color system** for Buefy v3 documentation and component theming.
- Added support for **Cleave.js** as a directive for input formatting.
- Updated all style variables and documentation to reflect Bulma v1 conventions.

### Fixes

- Resolved SCSS issues in `Dropdown`, `Navbar`, and `Input` loading states.
- Fixed deprecated Sass usage and lint/type check errors across the codebase.
- Updated unit tests to reflect new architecture and styling.

### Fixes (docs)

- Updated documentation for Sass and CSS variable usage.
- Refreshed component style variable references and examples.
- Migrated interactive examples to StackBlitz and updated Netlify deploy previews.

### Others

- Merged 28 commits for Bulma v1 migration and v3 release.
- Bumped version to `v3.0.0` and updated changelog accordingly.
- Cleaned up dev dependencies and workflows for modern build tools.

## [1.0.2](https://github.com/buefy/buefy/pull/4174)

### Fixes

- [#4139](https://github.com/buefy/buefy/pull/4139) Fixed various bugs in the `Autocomplete` component.
- [#4189](https://github.com/buefy/buefy/pull/4189) Fixed `Clockpicker` not closing properly and removed the `autoSwitch` prop.
- [#4156](https://github.com/buefy/buefy/pull/4156) Exported `SnackbarOpenParams` type for better TypeScript support.
- [#4176](https://github.com/buefy/buefy/pull/4176) Fixed issues in the `ImproveThis` component.
- Removed deprecated high contrast styles and references.
- Removed accidental dependencies and cleaned up unused references to `buefy-next`.

### Fixes (docs)

- [#4142](https://github.com/buefy/buefy/pull/4142) Updated documentation for Vue 3 components.
- [#4193](https://github.com/buefy/buefy/pull/4193) Cleaned up README content and formatting.
- Updated social and Discord links across documentation.
- Migrated interactive examples from CodePen to StackBlitz.

### Others

- [#4173](https://github.com/buefy/buefy/pull/4173) Version bump: package.json version set to 1.0.2
- [#4197](https://github.com/buefy/buefy/pull/4197) Update Changelog for version 1.0.2
- [#4184](https://github.com/buefy/buefy/pull/4184) Added `bulma` as a direct dependency of Buefy.
- [#4192](https://github.com/buefy/buefy/pull/4192) Cleaned up StackBlitz integration and dev dependencies.
- [#4196](https://github.com/buefy/buefy/pull/4196) Implemented Carbon Ads integration.
- Updated workflows and access levels for dev packages.
- Added reference to `ClockpickerFace` component.
- Added Buefy Collective metadata for community support.

## [1.0.1](https://github.com/buefy/buefy/pull/4077)

### Breaking changes

- [#4135](https://github.com/buefy/buefy/pull/4135) `Tooltip` introduced a new variant `is-auto` for the `position` prop and made it the new default.

### Fixes

- Updated workflows and scripts to reference the package as "buefy" instead of "@ntohq/buefy-next".
- Updated main repo references:
- package.json now points to the new repository and issues URLs.
- Linting, type check, and unit test scripts reference "buefy" workspace.
- All configuration and ignore files renamed/moved from buefy-next to buefy.

### Fixes (docs)

- README installation and usage instructions updated to use buefy as the npm package.
- Documentation now references buefy instead of @ntohq/buefy-next everywhere.
- Clarified developer release installation instructions and naming conventions in the README.

### Others

- Version bump: package.json version set to 1.0.1.
- jsconfig updated to reference new source directory.
- Large updates to package-lock.json and workflow YAML files to match new structure.

## [1.0.0](https://www.npmjs.com/package/buefy/v/1.0.0) depricated

This version was published more than 8 years before the intended release of Buefy 1.0 and does **not** represent the official, stable `v1`. It was released prematurely and lacks the features, structure, and design decisions that define the true `Buefy v1.0.0`

Please upgrade to `v1.0.1` or newer to access the latest architecture, complete documentation, and active support.

## Buefy-next 0.2.1 unreleased

Buefy-next 0.2.1 is now compiled with Vue 3.4.13, so the recommended Vue version is 3.4.13 or higher.

### Fixes

- [#274](https://github.com/ntohq/buefy-next/issues/274) `Table`, and `Tabs` caused memory leaks on Vue 3.5.
  `SlotComponent` which is internally used by `Table`, and `Tabs` ceased adding the update hook to the component specified to the `component` prop, and dropped the `event` prop.
- [#429](https://github.com/ntohq/buefy-next/issues/429) `Numberinput` may have accepted an invalid number as valid with Vue 3.4.28 or higher.
- [#434](https://github.com/ntohq/buefy-next/issues/434) The multi column sorting feature of `Table` did not work since Buefy-next v0.2.0.
- [#460](https://github.com/ntohq/buefy-next/issues/460) The `editable` prop of `Clockpicker` did not work (thanks @Moritz-Schmidt)
- [#461](https://github.com/ntohq/buefy-next/pull/461) The initial value of `Clockpicker` was not rendered (thanks @Moritz-Schmidt)
- [#461](https://github.com/ntohq/buefy-next/pull/461) `Clockpicker` did not work on a mobile device

### Others

- [#191](https://github.com/ntohq/buefy-next/issues/191) A warning message was added to the `Table` documentation to inform that specifying an inline arrow function to the `td-attrs` prop will cause infinite updates.
- [#435](https://github.com/ntohq/buefy-next/pull/435) The issue that an example of `Cleave.js` in the documentation for extensions did not work was fixed.

## Buefy-next 0.2.0

### New features

- [#151](https://github.com/ntohq/buefy-next/issues/151) Buefy-next was completely rewritten in TypeScript.
  The migration to TypeScript itself is not a breaking change as you can continue to use it in plain JavaScript projects.
  It just enhances the type checking capability which was partially provided in the past versions.

### Fixes

- [#17](https://github.com/ntohq/buefy-next/issues/17) `Dropdown` and `DropdownItem` got an unnecessary `tabindex` attribute.
- [#271](https://github.com/ntohq/buefy-next/issues/271) `Select` did not run HTML5 validation after emitting a "blur" event.
- [#357](https://github.com/ntohq/buefy-next/pull/357) `MenuItem` emitted "update:expanded" events with a wrong value.
- [#372](https://github.com/ntohq/buefy-next/pull/372) `TimepickerMixin` was using the obsolete `value` prop instead of `modelValue`.

### Others

- [#266](https://github.com/ntohq/buefy-next/pull/266) Update buefy.org links in README.md (thanks @uturnr)
- [#279](https://github.com/ntohq/buefy-next/pull/279) update installation for nuxt 3 (thanks @zhaolinlau)

## Buefy-next 0.1.4

### Breaking changes

- [#19](https://github.com/ntohq/buefy-next/issues/19) `MenuItem`'s `active` prop was renamed to `modelValue` so that Vue 3's `v-model` works.
  And an `update:modelValue` event is emitted instead of an `update:active` event when the `modelValue` prop is changed.

### Fixes

- [#256](https://github.com/ntohq/buefy-next/issues/256) `MenuList` warned missing `<b-icon>`
- [#257](https://github.com/ntohq/buefy-next/pull/257) The root index file had a meaningless `use(Buefy)` call
- [#34](https://github.com/ntohq/buefy-next/issues/34) `Colorpicker` accessed the undefined `mobileNative` property causing console warning
- [#35](https://github.com/ntohq/buefy-next/issues/35) `Colorpicker` warned missing `<b-button>`
- [#40](https://github.com/ntohq/buefy-next/issues/40) `Tag` warned missing `<b-icon>`
- [#23](https://github.com/ntohq/buefy-next/issues/23) `Datetimepicker` warned missing `<b-input>`
- [#24](https://github.com/ntohq/buefy-next/issues/24) `Message` warned missing `<b-progress>`
- [#241](https://github.com/ntohq/buefy-next/pull/241) `Clockpicker` lacked the `.vue` extension in the import path of `ClockpickerFace.vue`, and `NotificationNotice` also lacked the `.vue` extension in the import path of `Notification.vue` (thanks [@cwilby](https://github.com/cwilby))
- [#182](https://github.com/ntohq/buefy-next/issues/182) A console warning appeared when a `Modal` was programmatically opened with a custom component
- [#177](https://github.com/ntohq/buefy-next/issues/177) All the components had meaningless `use(...)` calls

### Fixes (docs)

- [#178](https://github.com/ntohq/buefy-next/issues/178) `CodepenEdit` caused console warning due to invalid `this.style` access
- [#171](https://github.com/ntohq/buefy-next/issues/171) `bluebird` required a workarouond to work with Vite

## Buefy-next 0.1.3

Buefy-next 0.1.3 includes all the relevant changes until Buefy 0.9.29.

### Breaking changes

- You can no longer install `@ntohq/buefy-next` directly from the GitHub repository.
  You can try developer releases instead.
  See <https://github.com/ntohq/buefy-next/pkgs/npm/buefy-next>

### New features

- The following components introduce a new prop `compat-fallthrough`, which determines whether the `class`, `style`, and `id` attributes are applied to the root element or the underlying element.
  If `compat-fallthrough` is `true`, they are applied to the root element, which is compatible with Buefy for Vue 2.
  The default value can be controlled by the `defaultCompatFallthrough` config option (`true` by default).
  [#16](https://github.com/ntohq/buefy-next/issues/16)
    - `BAutocomplete`:

        If `compat-fallthrough` is `true`, the attributes fall through to the root `<div>` element, otherwise to the underlying `BInput`.

    - `BBreadcrumbItem`:

        If `compat-fallthrough` is `true`, the attributes fall through to the root `<li>` element, otherwise to the underlying tag.

    - `BClockpicker`:

        If `compat-fallthrough` is `true`, the attributes fall through to the root `<div>` element, otherwise to the underlying `BInput`.

    - `BDatepicker`:

        If `compat-fallthrough` is `true`, the attributes fall through to the root `<div>` element, otherwise to the underlying `BInput`.

    - `BInput`:

        If `compat-fallthrough` is `true`, the attributes fall through to the root `<div>` element, otherwise to either of `<input>` or `<textarea>` element.

    - `BMenuItem`:

        If `compat-fallthrough` is `true`, the attributes fall through to the root `<li>` element, otherwise to the underlying tag.

    - `BNavbarDropdown`:

        If `compat-fallthrough` is `true`, the attributes fall through to the root `<div>` element, otherwise to the underlying tag.

    - `BNumberinput`:

        If `compat-fallthrough` is `true`, the attributes fall through to the root `<div>` element, otherwise to the underlying `<b-input>` component.

    - `BSelect`:

        If `compat-fallthrough` is `true`, the attributes fall through to the root `<div>` element, otherwise to the underlying `<select>` element.

    - `BSliderThumb`:

        If `compat-fallthrough` is `true`, the attributes fall through to the root `<div>` element, otherwise to the inner `<div>` element.

    - `BTable`:

        If `compat-fallthrough` is `true`, the attributes fall through to the root `<div>` element, otherwise to the underlying pagination components.

    - `BTaginput`:

        If `compat-fallthrough` is `true`, the attributes fall through to the root `<div>` element, otherwise to the underlying `BAutocomplete` component.

    - `BTimepicker`:

        If `compat-fallthrough` is `true`, the attributes fall through to the root `<div>` element, otherwise to the underlying `BInput`.

    - `BUpload`:

        If `compat-fallthrough` is `true`, the attributes fall through to the root `<label>` element, otherwise to the underlying `<input>` element.

- `BCarouselItem`, `BStepItem`, and `BTabItem` introduce a new prop `order`, which determines the order of each child item.
  By default, the order of each child item is determined by the sequence in which each child item is mounted.
  If any child item is unmounted and mounted again, the order may be changed (**BREAKING CHANGE**).
  You have to give explicit `order` if you want to maintain the order of child items consistent.

### Fixes

- Fix [#163](https://github.com/ntohq/buefy-next/pull/163) Missing `BMenuList` in production (thanks [@dword-design](https://github.com/dword-design))
- Fix [#124](https://github.com/ntohq/buefy-next/pull/124) Progress bar in `BNotification` component was not showing, when programmatically opened (thanks [@zhanghengxin](https://github.com/zhanghengxin))
- Fix [#131](https://github.com/ntohq/buefy-next/issues/131) Typo in the `copyAppContext` helper function.
  Programmatically opened components may be affected; e.g., `BModal`.
- Fix [#153](https://github.com/ntohq/buefy-next/issues/153) `useI18n` did not work in a setup script within the context of a programmatically opened `BModal`
- Fix [#16](https://github.com/ntohq/buefy-next/issues/16) Vue Compat: deprecation INSTANCE_ATTRS_CLASS_STYLE
- Fix [#197](https://github.com/ntohq/buefy-next/pull/197) Migrated `BSkeleton` to Vue 3 functional component as function (thanks [@hirokiky](https://github.com/hirokiky))
- Fix [#187](https://github.com/ntohq/buefy-next/issues/187) `BTabs` did not work in SSR due to `window` access
- Fix [#194](https://github.com/ntohq/buefy-next/issues/194) `_unregisterItem` of `ProviderParentMixin` would not work if child items did not have value.
  `BCarousel`, `BSteps`, `BTabs` are affected.

## Buefy-next 0.1.2

### Fixes

- Fix [#5](https://github.com/ntohq/buefy-next/issues/5) Horizontal `BField` wrapped a simple text element with an extra `BField`
- Fix [#8](https://github.com/ntohq/buefy-next/issues/8) `BTable` had an unexpected `tabindex` attribute containing "false"
- Fix [#20](https://github.com/ntohq/buefy-next/issues/20) `BMenuList` crashed with "TypeError: slots.default is not a function"
- Fix [#18](https://github.com/ntohq/buefy-next/issues/18) `BFieldBody` crashed with "TypeError: this.$slots.default is not a function".
  `BField` may be affected.
- Fix [#29](https://github.com/ntohq/buefy-next/issues/29) Burger menu of `BNavbar` had an unexpected `aria-expanded` attribute with false
- Fix [#28](https://github.com/ntohq/buefy-next/issues/28) `BNavbar` crashed with "TypeError: this.$slots.brand is not a function"
- Fix [#36](https://github.com/ntohq/buefy-next/issues/36) `BFieldBody` could not resolve `BField`.
  `BField` may be affected.
- Fix [#44](https://github.com/ntohq/buefy-next/issues/44) `BSlotComponent` crashed with "TypeError: Cannot read properties of undefined (reading 'default')".
  Components using `BSlotComponent` may be affected; i.e., `BTable`, `BTabs`.
- Fix [#33](https://github.com/ntohq/buefy-next/issues/33) Thumb of `BSlider` had an unexpected `aria-disabled` attribute with "false"
- Fix [#45](https://github.com/ntohq/buefy-next/issues/45) `BSlotComponent` did not handle update events from underlying component.
  `BTabItem`s with a custom header slot may be affected.
- Fix [#42](https://github.com/ntohq/buefy-next/issues/42) `BTabs` did not respond to key interactions
- Fix [#39](https://github.com/ntohq/buefy-next/issues/39) `BPaginationButton` had ab unexpected `aria-current` attribute with "false"
- Fix [#26](https://github.com/ntohq/buefy-next/issues/26) `BCollapse` warned a non-function value for the default slot
- Fix [#32](https://github.com/ntohq/buefy-next/issues/32), [#101](https://github.com/ntohq/buefy-next/issues/101) No plugins were available on programmatically opened components: `BDialog`, `BLoading`, `BModal`, `BNotification`, `BSnackbar`, and `BToast`

## Buefy-next pre 0.1.2

### Breaking changes

- **Vue.js** 3.0+ is now the minimum required version
- `v-model` binding of the following components conform to Vue 3; i.e., `value` → `modelValue`, `@input` → `@update:modelValue`. See also [MIGRATION-NOTE.md](./MIGRATION-NOTE.md#v-model-binding).
    - `Autocomplete` ([#8d9e800adb23a01db0dbffcefad48fab794ac690](https://github.com/buefy/buefy/commit/8d9e800adb23a01db0dbffcefad48fab794ac690))
    - `Carousel` ([#b2a8d88db86bfc0a75f48624bbd5f96d82f9f559](https://github.com/buefy/buefy/commit/b2a8d88db86bfc0a75f48624bbd5f96d82f9f559))
    - `CarouselList` ([#16a2e777010db6c714f3694e03682ce7e74d2be8](https://github.com/buefy/buefy/commit/16a2e777010db6c714f3694e03682ce7e74d2be8))
    - `Checkbox` (`CheckRadioMixin`) ([#c8aad46a709e7f99bc061ba28f2e650c0be223ca](https://github.com/buefy/buefy/commit/c8aad46a709e7f99bc061ba28f2e650c0be223ca))
    - `Clockpicker` (`TimepickerMixin`) ([#33e4086186446abd6f7ed82fe86b5e029090adb3](https://github.com/buefy/buefy/commit/33e4086186446abd6f7ed82fe86b5e029090adb3))
    - `Collapse` used to have a custom `v-model` binding to `open` which is renamed to `modelValue` ([#690d28996dd2eecc1e5059f5ef349351c017f533](https://github.com/buefy/buefy/commit/690d28996dd2eecc1e5059f5ef349351c017f533))
    - `Colorpicker` ([#7011781d25761744468220ae4f63fdba1cb93120](https://github.com/buefy/buefy/commit/7011781d25761744468220ae4f63fdba1cb93120))
    - `Datepicker` ([#c99a8dd0d4cdc5ae27f5eb0677d7a4e80c45bc1c](https://github.com/buefy/buefy/commit/c99a8dd0d4cdc5ae27f5eb0677d7a4e80c45bc1c))
    - `Datetimepicker` ([#c3b8668d300f4d607b1d03973e72e406914ef404](https://github.com/buefy/buefy/commit/c3b8668d300f4d607b1d03973e72e406914ef404))
    - `Dropdown` ([#a18bf8d12d5245427473ad73d51bc7f72ac13a87](https://github.com/buefy/buefy/commit/a18bf8d12d5245427473ad73d51bc7f72ac13a87))
    - `Input` ([#f4f69bae0eef7a604d67e2be059771e929073919](https://github.com/buefy/buefy/commit/f4f69bae0eef7a604d67e2be059771e929073919))
    - `Loading` used to have a custom `v-model` binding to `active` which is renamed to `modelValue` ([#bf6e9cd680298b1a8b572bdb1d742f9ac0eca769](https://github.com/buefy/buefy/commit/bf6e9cd680298b1a8b572bdb1d742f9ac0eca769))
    - `Message` (`MessageMixin`) used to have a custom `v-model` binding to `active` which is renamed to `modelValue` ([#d3ec84f1e5f5abef980d2739fe079f2241a71b77](https://github.com/buefy/buefy/commit/d3ec84f1e5f5abef980d2739fe079f2241a71b77))
    - `Modal` used to have a custom `v-model` binding to `active` which is renamed to `modelValue` ([#8b05481a20ec8bccb03f1c98ad5556442e79258b](https://github.com/buefy/buefy/commit/8b05481a20ec8bccb03f1c98ad5556442e79258b))
    - `Navbar` used to have a custom `v-model` binding to `active` which is renamed to `modelValue` ([#5bc62ffbeba831f60fe1b755b2e5fe7c5e25d3ed](https://github.com/buefy/buefy/commit/5bc62ffbeba831f60fe1b755b2e5fe7c5e25d3ed))
    - `Numberinput` ([#768a9573fd1b1eab90b6404ea922374e3bfa327b](https://github.com/buefy/buefy/commit/768a9573fd1b1eab90b6404ea922374e3bfa327b))
    - `Pagination` used to have a custom `v-model` binding to `current` which is renamed to `modelValue` ([#33aaf4e15270d24116e0c133868992cf6ae2ca99](https://github.com/buefy/buefy/commit/33aaf4e15270d24116e0c133868992cf6ae2ca99))
    - `Rate` ([#047536cd47d667a51f0d2b02eabf23a128f99c41](https://github.com/buefy/buefy/commit/047536cd47d667a51f0d2b02eabf23a128f99c41))
    - `Select` ([#5b103a54c58fe2aad4240e1adfa64dacba35f66b](https://github.com/buefy/buefy/commit/5b103a54c58fe2aad4240e1adfa64dacba35f66b))
    - `Sidebar` used to have a custom `v-model` binding to `open` which is renamed to `modelValue` ([#8b55d7c9d1863b12a2cbc98b0601dc865b56d3e7](https://github.com/buefy/buefy/commit/8b55d7c9d1863b12a2cbc98b0601dc865b56d3e7))
    - `Slider` (`SliderThumb`) ([#a18bf8d12d5245427473ad73d51bc7f72ac13a87](https://github.com/buefy/buefy/commit/a18bf8d12d5245427473ad73d51bc7f72ac13a87))
    - `Steps` (`TabbedMixin`) ([#defe37960d284e6de81d3e273e1a18c33b12e2a5](https://github.com/buefy/buefy/commit/defe37960d284e6de81d3e273e1a18c33b12e2a5))
    - `Switch` ([#1a878a9f7b9851e610329d1f82208d8103505cb2](https://github.com/buefy/buefy/commit/1a878a9f7b9851e610329d1f82208d8103505cb2))
    - `Tabs` (`TabbedMixin`) ([#defe37960d284e6de81d3e273e1a18c33b12e2a5](https://github.com/buefy/buefy/commit/defe37960d284e6de81d3e273e1a18c33b12e2a5))
    - `Taginput` ([#9e29ecc11439f223a1f8f2d140a495680df14903](https://github.com/buefy/buefy/commit/9e29ecc11439f223a1f8f2d140a495680df14903))
    - `Upload` ([#6f8952ec1389b1f74683f69fb04aac4beae62140](https://github.com/buefy/buefy/commit/6f8952ec1389b1f74683f69fb04aac4beae62140))
- A brand-new Vue app is created to programmatically mount the following components.
  **Any plugins including Buefy itself cannot be used** in a programmatically mounted component.
  See also [MIGRATION-NOTE.md](./MIGRATION-NOTE.md#component-alone-cannot-mount-itself).
    - `Dialog` ([#a415f3aef052fdc39c5322372ae0f7d8665c6e9f](https://github.com/buefy/buefy/commit/a415f3aef052fdc39c5322372ae0f7d8665c6e9f))
    - `Loading` ([#bf6e9cd680298b1a8b572bdb1d742f9ac0eca769](https://github.com/buefy/buefy/commit/bf6e9cd680298b1a8b572bdb1d742f9ac0eca769))
    - `Modal` ([#8b05481a20ec8bccb03f1c98ad5556442e79258b](https://github.com/buefy/buefy/commit/8b05481a20ec8bccb03f1c98ad5556442e79258b))
    - `Notification` ([#82136338ca6cdf7be3b4b2d134e457074f5ffcb1](https://github.com/buefy/buefy/commit/82136338ca6cdf7be3b4b2d134e457074f5ffcb1))
    - `Snackbar` ([#43193759a7d88d2ba04407fb8829f0e9196ddf83](https://github.com/buefy/buefy/commit/43193759a7d88d2ba04407fb8829f0e9196ddf83))
    - `Toast` ([#c8643f56d1ecd775e8746f24d8c0ac81dd1df505](https://github.com/buefy/buefy/commit/c8643f56d1ecd775e8746f24d8c0ac81dd1df505))
- Indexing of `StepItem`, and `CarouselItem` is changed.
  Indexes in the default slot are no longer respected.
  They are indexed in the order of creation instead.
  You have to specify the `order` prop to keep the ordering of items.
  See also [MIGRATION-NOTE.md](./MIGRATION-NOTE.md#component-cannot-be-obtained-from-a-slot).
  ([#defe37960d284e6de81d3e273e1a18c33b12e2a5](https://github.com/buefy/buefy/commit/defe37960d284e6de81d3e273e1a18c33b12e2a5))

### Fixes

- A lot of Vue 3 related errors are fixed.
  Please refer to [MIGRATION-NOTE.md](./MIGRATION-NOTE.md) for more details.
- A lot of ESLint errors, and warnings are fixed, as the ESLint rule version has been upgraded.
- The type of the `cancelText` prop of `Snackbar` is fixed. It used to be `String | null`, and ended up with a type error. It is now `String`.

## 0.9.29

### Fixes

- Fix [#4017](https://github.com/buefy/buefy/issues/4017) `Tooltip` - AbortController is not defined in SSR mode (Nuxt)
- Fix [#4018](https://github.com/buefy/buefy/issues/4018) Browser tab froze when `Field` with both `grouped` and `horizontal` props `true` got a validation error. However, there is another issue that validation errors cannot be reset once they are set if `grouped` and `horizontal` are combined.

## 0.9.28

### New features

- [#3862](https://github.com/buefy/buefy/issues/3862) Expose `isActiveDetailRow` method in the default scoped slot props of table column (thanks @OrestHk)
- [#3863](https://github.com/buefy/buefy/issues/3863) Add `active` event emitted when dropdown turns active/inactive (thanks @daniil4udo)

### Fixes

- Fix [#3961](https://github.com/buefy/buefy/issues/3961) Dropdown with "hover" trigger incorrectly rendered on mobile devices
- Fix [#3963](https://github.com/buefy/buefy/issues/3963) No dropdown showed up if the data array was empty and only the footer slot was registered (thanks @GMartigny)
- Fix [#3971](https://github.com/buefy/buefy/issues/3971) Problems with table headers and dates due to 0.9.25 → 0.9.27 changes
- Fix [#3971](https://github.com/buefy/buefy/issues/3971) Percentage width on table columns doubly applied
- Fix [#3991](https://github.com/buefy/buefy/pull/3991) Potential call after unmount in the following components (thanks @Arooba-git):
    - `NumberInput`
    - `Sidebar`
- Fix [#3991](https://github.com/buefy/buefy/pull/3991) Potential listener leaks in `SliderThumb` (thanks @Arooba-git)
- Fix [#4000](https://github.com/buefy/buefy/pull/4000) Potential call after unmount in the following components (thanks @Arooba-git):
    - `Autocomplete`
    - `ColorpickerHSLRepresentationSquare`
    - `ColorpickerHSLRepresentationTriangle`
    - `Dropdown`
    - `Slider`
    - `Taginput`
    - `Tooltip`

## 0.9.27

### New features

- Add `render-on-mount` prop to modal
- Add `startLoading` and `stopLoading` methods to dialog (thanks @zhanghengxin)
- Add drag-and-drop support to table for mobile devices

### Fixes

- Fix dropdown position when autocompleted and appended to body (thanks @francisfontoura)
- Fix b-button nativeType for tag 'input' (thanks @mistersaal)
- Fix [#3887](https://github.com/buefy/buefy/issues/3887) Invalid type error for tags
- Fix [#3872](https://github.com/buefy/buefy/issues/3872) SVG icons too large in Safari
- Fix [#3753](https://github.com/buefy/buefy/issues/3753) and [#3065](https://github.com/buefy/buefy/issues/3065) Tooltip Glitchy
- Fix [#3726](https://github.com/buefy/buefy/issues/3726) Horizontal scrollable table ignores column width
- Fix [#2886](https://github.com/buefy/buefy/issues/2886) and [#3034](https://github.com/buefy/buefy/issues/3034) sort icons on Table overlapped next columns
- Fix [#2621](https://github.com/buefy/buefy/issues/2621) Modal: Display close button in mobile version
- Fix [#2681](https://github.com/buefy/buefy/issues/2681) Table: customSort does not work when sortMultiple is enabled
- Fix [#3939](https://github.com/buefy/buefy/issues/3939) unnecessary component duplication in navbar-item
- Fix [#3074](https://github.com/buefy/buefy/issues/3074) Tag with close in tag list produces unwanted offset

## 0.9.26

Withdrawn due to missing `dist` folder in the package.

## 0.9.25

Include updates on documentation only.

## 0.9.24

### New features

- Add `mobile-modal` prop to clockpicker (thanks @julzELO)
- Add `input-id` prop to checkbox (thanks @ajomuch92)
- Add `nearby-month-days` prop to datetimepicker (thanks @gmercey)

### Fixes

- Fix [#3826](https://github.com/buefy/buefy/issues/3826) Disabled radio button has cursor 'pointer' (thanks @amal-qb)
- Fix [#3838](https://github.com/buefy/buefy/issues/3838) Sidebar image not displaying in the documentation (thanks @amal-qb)
- Fix [#3780](https://github.com/buefy/buefy/issues/3780) Expired and broken websites in expo page (thanks @amal-qb)
- Fix [#3698](https://github.com/buefy/buefy/issues/3698) Number input null issue fix (thanks @amal-qb and @navedqb)
- Fix [#3782](https://github.com/buefy/buefy/issues/3782) Numberinput: fix long-press breaking when disabled (thanks @SylvainMarty)
- Fix [#3802](https://github.com/buefy/buefy/issues/3802) Full width sidebar doesn't have a close button (thanks @amal-qb)
- Fix [#3876](https://github.com/buefy/buefy/issues/3876) Datepicker keyboard navigation causes browser hangup
- Fix [#3884](https://github.com/buefy/buefy/issues/3884) Validation error on Input not reset by programmatically correcting the value
- Fix [#3883](https://github.com/buefy/buefy/issues/3883) Validation error on Field with multiple child components (addons) persists after value is corrected

## 0.9.23

### Breaking changes

- Drop IE11 support

### New features

- Add `trigger-tabindex` prop to dropdown (thanks @Spacarar)
- Pass Dropdown active state to DatePicker trigger slot (thanks @GMartigny)
- Add `custom-content-class` prop to modal (thanks @ajomuch92)
- Add `keep-open` prop to taginput (thanks @CobraClutch)

### Fixes

- Fix [#3786](https://github.com/buefy/buefy/issues/3786) the calculation of the checkIfReachedTheEndOfScroll when footer is present and using arrow keys to navigate down the list
- Fix scope message/notification auto-close progress style (thanks @gmercey)
- Fix [#3433](https://github.com/buefy/buefy/issues/3433) dropdown trigger-tabindex prop (thanks @Spacarar)
- Fix Use the color-parser props for colorPicker value (thanks @GMartigny)
- Fix [#3708](https://github.com/buefy/buefy/issues/3708) sidebar closing on dynamic content click (thanks @OrestHk)
- Fix [#3779](https://github.com/buefy/buefy/issues/3779) Wrap b-table select all button with slot (thanks @Minhyme)
- Fix [#3760](https://github.com/buefy/buefy/issues/3760) show dropdown content based on breakpoints (thanks @geeksilva97)
- Fix [#3272](https://github.com/buefy/buefy/issues/3272) set class on tabitem
- Fix Active/disable infinite scroll (thanks @Sjerd)
- Fix Update VeeValidate.vue (thanks @scriptburn)
- Fix [#3826](https://github.com/buefy/buefy/issues/3826) Disabled radio button has cursor 'pointer' (thanks @amal-qb)
- Fix Fire event when Colorpicker RGB inputs are changed (thanks @RuslanGetmansky)
- Fix add .vue extension to component imports (thanks @daniil4udo)

## 0.9.22

### New features

- Shipped with Bulma 0.9.4 ([release note](https://github.com/jgthms/bulma/releases/tag/0.9.4))
- Add `messages` prop to message slot in field (thanks @GMartigny)
- Add `long-press` prop to number input (thanks @SylvainMarty )

## Fixes

- Fix input type not updated when type prop is changed (thanks @GMartigny)
- Fix horizontal classes typo (thanks @daniil4udo)
- Fix [#3484](https://github.com/buefy/buefy/issues/3484) table overflow when last column is numeric (thanks @gmercey)
- Fix [#3731](https://github.com/buefy/buefy/issues/3731) input with emoji don't show the right length (thanks @joaoGabriel55)

## 0.9.21

## Fixes

- Fix [#3734](https://github.com/buefy/buefy/issues/3734) refresh columns on destroy
- Fix setting type html attribute on non-button tags (thanks @tcitworld)

## 0.9.20

### New features

- Add search feature to docs (thanks @Mars073)
- Add `checkbox-type` prop to table (thanks @Mars073)

### Fixes

- Fix [#3432](https://github.com/buefy/buefy/issues/3432) accessibility using keyboard on checkbox into the table (thanks @chadlafontaine)
- Fix [#3705](https://github.com/buefy/buefy/issues/3705) validation error on focus instead of blur (thanks @lucraraujo)
- Fix [#3707](https://github.com/buefy/buefy/issues/3707) field inner type
- Fix issues about colorpicker (thanks @Mars073)
- Fix expaned on menu item (thanks @adamgreenhall)
- Fix clockpicker close (thanks @s-nesbigall)

## 0.9.19

### Fixes

- Fix theme css build

## 0.9.18

### New features

- Add open and close events to tooltip (thanks @GMartigny)
- Improve accessibility of dropdown, collapse and tabs (thanks @mateuswetah)

### Fixes

- Fix [#2889](https://github.com/buefy/buefy/issues/2889) tooltip when append-to-body
- Fix [#2998](https://github.com/buefy/buefy/issues/2998) sidebar close when content is dynamic
- Fix [#3677](https://github.com/buefy/buefy/issues/3677) emit active-change when hoverable

## 0.9.17

### Fixes

- Fix [#3676](https://github.com/buefy/buefy/issues/3676) table sort when backend

## 0.9.16

### New features

- **Add Font Awesome 6 support** (http://fontawesome.com/)

### Fixes

- Fix [#3672](https://github.com/buefy/buefy/issues/3672) filter table when multiple filters
- Fix colorpicker sass warnings (thanks @SomethingNew71)

## 0.9.15

### New features

- **New component: Colorpicker**, [see docs](https://buefy.org/documentation/colorpicker) (thanks @Mars073)
- Add year to `week-number-click` event (thanks @geeksilva97)
- Add `icon-size` prop to notification (thanks @matt3188)
- Add **page input** to pagination and table (thanks @chadlafontaine)
- Allow any keyword as step of numberinput (thanks @OrestHk)

### Fixes

- Fix [#3614](https://github.com/buefy/buefy/issues/3614) display zero in numberinput (thanks @rockandre)
- Fix [#3649](https://github.com/buefy/buefy/issues/3649) datetimepicker parser when minute is 59
- Fix [#3663](https://github.com/buefy/buefy/issues/3663) increment/decrement when v-model is null/undefined
- Fix [#3664](https://github.com/buefy/buefy/issues/3664) clip when mobile dropdown is active as modal (thanks @Jimmar)
- Fix reset multi-sort table (thanks @nimaebra)
- Fix tooltip span to div, w3 validation (thanks @nimbleStalker)

## 0.9.14

### New features

- Add normalize string for search in tables (thanks @matheushahnn)
- Add year to `week-number-click` event (thanks @geeksilva97)
- Add `start` and `end` slot to tabs
- Add `active-change` event to navbar dropdown (thanks @arusahni)

### Fixes

- Fix table sort when null values (thanks @Ryan-Case-SingleStone)
- Fix queue notification (thanks @geeksilva97)
- Fix upload validation (thanks @l1bra2013)
- Fix [#3599](https://github.com/buefy/buefy/issues/3599) table using multiple column filters
- Fix [#3624](https://github.com/buefy/buefy/issues/3624) reset hovered autocomplete

## 0.9.13

## Fixes

- Fix reset type and message when inner field

## 0.9.12

## Fixes

- Fix [#3571](https://github.com/buefy/buefy/issues/3571) `custom-class` prop to image
- Fix [#3572](https://github.com/buefy/buefy/issues/3572) datepicker timezone
- Fix [#3577](https://github.com/buefy/buefy/issues/3577) field loop using message

## 0.9.11

### New features

- **New component: Breadcrumb**, [see docs](https://buefy.org/documentation/breadcrumb) (thanks @mouadTaoussi)
- Add progress bar (remaining time to close) to notification (thanks @mouadTaoussi)
- Add `selectable-header` and `selectable-footer` props to autocomplete (thanks @JDurman)
- Add `close-button-aria-label` prop to modal (thanks @tcitworld)
- Add navbar burger and dropdowns to be focusable and keyboard selectable (thanks @tcitworld)

### Fixes

- Fix stay open on mouse click when autocomplete is keep-open
- Fix emitting autocomplete header and footer events (thanks @geeksilva97)
- Fix loading when using fixed navbar (thanks @geeksilva97)
- Fix datetimepicker when use granularity (thanks @geeksilva97)
- Fix numberinput increment bug (thanks @geeksilva97)
- Fix [#3475](https://github.com/buefy/buefy/issues/3475) attributes duplication on navbar (thanks @GMartigny)
- Fix [#3490](https://github.com/buefy/buefy/issues/3490) duplicate tags on select with enter and allow-new
- Fix [#3543](https://github.com/buefy/buefy/issues/3543) focused date when is range
- Fix [#3277](https://github.com/buefy/buefy/issues/3277) avoid to emit event when `clear-on-select`
- Fix [#3418](https://github.com/buefy/buefy/issues/3418) timepicker hour 12 displayed as 0 (thanks @cain)

## 0.9.10

### Fixes

- Fix double `select` event when `clear-on-select`
- Fix event prevent on "Tab" key of autocomplete

## 0.9.9

### New features

- Add `tag` prop to navbar dropdown (thanks @GMartigny)
- Add `select-on-click-outside` prop to autocomplete (thanks @elisamuelps)
- Add `aria-labelledby` prop to checkbox and switch (thanks @milad-mirkarimi)
- Add `icon-right` and `icon-right-clickable` props to datepicker and datetimepicker (thanks @rubjo)
- Add `caption` prop to table (thanks @eveenendaal)
- Add `pause-on-hover` prop to toast (thanks @milad-mirkarimi)
- Improve number input validation (thanks @fabiofdsantos)
- Enable click event to notification (thanks @franciscoh017)
- Show switch control label if slot exists (thanks @cain)
- Prevent emitting the prompt value when inputted text is compositing (thanks @soudai-s)

### Fixes

- Fix autocomplete using `keep first` (thanks @dauriata)
- Fix combination of filters with custom searches (AND operator) (thanks @massimozappino)
- Fix avoid reading undefined range on datepicker (thanks @apauly)
- Fix sidebar delay on hover leave (thanks @holtolee)
- Fix [#3431](https://github.com/buefy/buefy/issues/3431) disable sort when column is not sortable (multisort)
- Fix [#3438](https://github.com/buefy/buefy/issues/3438) reset current tag when duplicated
- Fix [#3442](https://github.com/buefy/buefy/issues/3442) wrong prop on timepicker
- Fix [#3461](https://github.com/buefy/buefy/issues/3461) check if a detail row is visible before trying to close it (thanks @GMartigny)
- Fix [#3473](https://github.com/buefy/buefy/issues/3473) emit typing to force reload items on tagsinput

## 0.9.8

### New features

- Shipped with Bulma 0.9.3 ([release note](https://github.com/jgthms/bulma/releases/tag/0.9.3))
- Support `keep first` on taginput elements (thanks @fabiofdsantos)
- Add missing typehints for the notification component (thanks @maartenvanasperen)
- Improve accessibility to dropdown and autocomplete (thanks @eveenendaal)
- Add `detail-icon` prop to Table component (thanks @holtolee)
- Add `delay` prop to Sidebar component (thanks @holtolee)

### Fixes

- Fix [#3329](https://github.com/buefy/buefy/issues/3329) checkbox autocompletion (thanks @markovejnovic)
- Fix datepicker tab navigation with `nearby-selectable-month-days` prop (thanks @Raljuk)
- Fix [#3342](https://github.com/buefy/buefy/issues/3342) iPad detection (thanks @lboecker)
- Fix [#3333](https://github.com/buefy/buefy/issues/3333) multiple datepicker stay on month on date removal (thanks @mateusbw)
- Fix [#3366](https://github.com/buefy/buefy/issues/3366) notification animation effect on close (thanks @LeoMouyna)

## 0.9.7

### New features

- Add transition appear to tabs/steps (thanks @jermel)
- Add `draggable-column` prop to table (thanks @T0RAT0RA)

### Fixes

- Resotre tzOffeset on datetimepicker
- Fix [#3224](https://github.com/buefy/buefy/issues/3224) datepicker on select a date in the next month when multiple (thanks @markokos01)
- Fix [#3278](https://github.com/buefy/buefy/issues/3278) weekdays off by one day (thanks @waldeck-dev)
- Fix [#3280](https://github.com/buefy/buefy/issues/3280) controls on number-input when disabled (thanks @service-paradis)

## 0.9.6

### Fixes

- Fix datetimepicker timezone
- Fix datepicker when append-to-body and auto open when value change (thanks @service-paradis)
- Fix [#3258](https://github.com/buefy/buefy/issues/3258) remove outline from step-item and tab-item on focus (thanks @service-paradis)
- Fix [#3262](https://github.com/buefy/buefy/issues/3262) first option selected on taginput when autocomplete (thanks @fabiofdsantos)

## 0.9.5

### New features

- Shipped with Bulma 0.9.2 ([release note](https://github.com/jgthms/bulma/releases/tag/0.9.2))
- Add `rounded` prop to Upload (thanks @major-mayer)
- Add `icon-right-type` prop to Input (thanks @Propaganistas)
- Add `icon-right` prop to Datepicker (thanks @darotar)
- Add `cancel-text` prop to Snackbar (thanks @adamgreenhall)
- Add `indefinite` prop to Toast (thanks @service-paradis)
- Automatically select hovered option on blur for Autocomplete (thanks @fabiofdsantos)
- Add `aria-label` prop to Modal (thanks @crowdcow-shae)
- Add `alt` attribute to placeholder image (thanks @chazmcgarvey )
- Add `caption` slot to Image (thanks @chazmcgarvey )
- Add `defaultSwitchRounded` default configuration option (thanks @service-paradis)
- Add `detail-transition` prop to Table (thanks @service-paradis)
- Accept Date as values for Select (thanks @service-paradis)
- Display events on unselectable Datepicker cell (thanks @service-paradis)
- Add `aria-minus-label` and `aria-plus-label` functions for `b-numberinput` (thanks @service-paradis)
- Add `th-attrs` and `td-attrs` functions for `b-table`
- Improve a11y on tab component (thanks @service-paradis)

### Fixes

- Fix [#2678](https://github.com/buefy/buefy/issues/2678): tab navigation with `boxed` navbar dropdown (thanks @yuwu9145)
- Fix [#2848](https://github.com/buefy/buefy/issues/2848): incorrect inset shadow for `b-radio-button` (thanks @service-paradis)
- Fix [#2879](https://github.com/buefy/buefy/issues/2879): open DatetimePicker using the enter key (thanks @service-paradis)
- Fix [#2990](https://github.com/buefy/buefy/issues/2990): table sorting on multiple column (thanks @yuwu9145)
- Fix [#2994](https://github.com/buefy/buefy/issues/2994): table striped style with sticky columns (thanks @service-paradis)
- Fix [#3011](https://github.com/buefy/buefy/issues/3011): blur events for ClockPicker (thanks @yuwu9145)
- Fix [#3022](https://github.com/buefy/buefy/issues/3022): use aria labels on table pagination buttons (thanks @service-paradis)
- Fix [#3028](https://github.com/buefy/buefy/issues/3028): use aria labels on pagination next/previous buttons (thanks @service-paradis)
- Fix [#3035](https://github.com/buefy/buefy/issues/3035): autocomplete default content width in modal
- Fix [#3040](https://github.com/buefy/buefy/issues/3040): fix mutation of value in multiple dropdown (thanks @VictorCazanave)
- Fix [#3056](https://github.com/buefy/buefy/issues/3056): reset time on carousel when using arrows (thanks @harryJst)
- Fix [#3104](https://github.com/buefy/buefy/issues/3104): `defaultDialogConfirmText` not working
- Fix [#3107](https://github.com/buefy/buefy/issues/3107): keyboard usage with Datepicker date range (thanks @service-paradis)
- Fix [#3109](https://github.com/buefy/buefy/issues/3109): handle number values as expected for NumberInput (thanks @yuwu9145)
- Fix [#3113](https://github.com/buefy/buefy/issues/3113): dropdown with `append-to-body` `z-index` when inactive (thanks @Dragoncall)
- Fix [#3119](https://github.com/buefy/buefy/issues/3119): duplicated `hovered` event with Autocomplete (thanks @fabiofdsantos)
- Fix [#3124](https://github.com/buefy/buefy/issues/3124): restore tree shaking functionnality with default config (thanks @MartinodF)
- Fix [#3135](https://github.com/buefy/buefy/issues/3135): multiple `fixed` Navbar on the same page (thanks @WTDuck)
- Fix [#3161](https://github.com/buefy/buefy/issues/3161): display close button when Modal is displayed at start (thanks @aglio)
- Fix [#3168](https://github.com/buefy/buefy/issues/3168): wrong DatetimePicker behavior with empty value
- Fix [#3177](https://github.com/buefy/buefy/issues/3177): navigate to Datepicker footer using Tab (thanks @service-paradis)
- Fix [#3195](https://github.com/buefy/buefy/issues/3195): Tooltip `auto-close` with `inside` and `outside` (thanks @elC0mpa)
- Fix [#3216](https://github.com/buefy/buefy/issues/3216): unexpected form submit on enter in Autocomplete
- Fix [#3226](https://github.com/buefy/buefy/issues/3226): reactive Datepicker dates when using `multiple` (thanks @service-paradis)
- Fix [#3235](https://github.com/buefy/buefy/issues/3235): emit event on Table listeners (thanks @service-paradis)
- Fix [#3247](https://github.com/buefy/buefy/issues/3247): Remove extraneous a element in tag (thanks @service-paradis)

## 0.9.4

### New features

- Shipped with Bulma 0.9.1
- Add `is-light` variant to tooltip (thanks @service-paradis)
- Add support for multiple progress bars (thanks @service-paradis)
- Add `cellclick` event to b-table (thanks @dauriata)
- Add `controls-alignment` prop to Numberinput (thanks @jonagoldman)
- Add `left-label` prop to switch component (thanks @kaangokdemir)
- Add `indicator` prop to show Slider value inside thumb (thanks @re2005)
- Add `autoFocus` prop to Modal (thanks @mateuswetah)
- Add `aria-close-label` prop to Taginput (thanks @service-paradis)
- Support `locale` in Slider (thanks @service-paradis)
- Add `sticky-checkbox` option to b-table (thanks @Numenorian)
- Add `rounded` prop to table pagination (thanks @nastiaKuzanastasia.kuznetsova)
- Add `tooltip-always` prop for Slider component (thanks @kaangokdemir)
- Add `#header` slot inside of b-message to place a custom header (thanks @m4st3rm4tz3)
- Add `week-number-click` event to Datepicker
- Add toggleDetails to default Table slot
- Add `invalid` event to Upload (thanks @adamgreenhall)
- Add `custom-search` prop to table column

### Fixes

- Fix [#2858](https://github.com/buefy/buefy/issues/2858): Too much events fired by BNavbar component (thanks @service-paradis)
- Fix problem using `lazy` prop for Image component (thanks @service-paradis)
- Fix [#2862](https://github.com/buefy/buefy/issues/2862): setSelect null when clear button is triggered (thanks @re2005)
- Fix [#2851](https://github.com/buefy/buefy/issues/2851): table current page update parent value (thanks @re2005)
- Fix [#2865](https://github.com/buefy/buefy/issues/2865): table visible column count (thanks @service-paradis)
- Fix [#2893](https://github.com/buefy/buefy/issues/2893): select height in Datepicker when using `label-position="inside"` (thanks @service-paradis)
- Fix [#2904](https://github.com/buefy/buefy/issues/2904): check for null/undefined and not any false for Numberinput (thanks @damian-bal)
- Use `$slider-track-background` for Slider track background (thanks @service-paradis)
- Fix [#2853](https://github.com/buefy/buefy/issues/2853): Sidebar closes when clicking on dynamically visible elements (thanks @service-paradis)
- Fix [#2916](https://github.com/buefy/buefy/issues/2916): select inside carousel (thanks @Tofandel)
- Fix [#2683](https://github.com/buefy/buefy/issues/2683): Datepicker focus when using arrow keys (thanks @service-paradis)
- Fix Datepicker initial value fullYear when v-model is present (thanks @re2005)
- Fix [#2914](https://github.com/buefy/buefy/issues/2914): Label overlapping input text (thanks @service-paradis)
- Fix [#2933](https://github.com/buefy/buefy/issues/2933): sidebar `can-cancel` docs
- Fix [#2909](https://github.com/buefy/buefy/issues/2909): `rounded prop` to datetimepicker
- Fix [#2938](https://github.com/buefy/buefy/issues/2938): border-right missing in timepicker select (thanks @service-paradis)
- Fix [#2949](https://github.com/buefy/buefy/issues/2949): Do not emit drag/drop events if table is not `draggable` (thanks @service-paradis)
- Fix [#2945](https://github.com/buefy/buefy/issues/2945): Checking if `minNumber` is undefined before assigning it in NumberInput (thanks @elC0mpa)
- Fix dropdown when expanded and `append-to-body`
- Fix [#2940](https://github.com/buefy/buefy/issues/2940): trigger tooltip when `append-to-body`
- Fix MenuItem expanded prop update (thanks @aquaminer)
- Fix [#2944](https://github.com/buefy/buefy/issues/2944): header slot on tabs (thanks @yuchaosydney)
- Fix [#2871](https://github.com/buefy/buefy/issues/2871): Improve tabbing with autocompleted taginputs (thanks @rubjo)
- Fix [#3003](https://github.com/buefy/buefy/issues/3003): close tooltip when triggers is focus
- Fix [#2918](https://github.com/buefy/buefy/issues/2918): columns prop when individual import
- Fix sidebar z-index
- Fix [#2977](https://github.com/buefy/buefy/issues/2977): disable scroll when sidebar is overlay

## 0.9.3

### New features

- Add `animation` prop to steps and tabs
- Add `range` to datepicker when type is `month` (thanks @ryo-gk)
- Add `after-enter` and `after-leave` events tp modal (thanks @aglio)
- Add `min-step` prop to number input (thanks @abroekhof)
- Add `lazy` prop to input (thanks @304NotModified)
- Add `centered` propt to navbar (thanks @holtolee)
- Add new progress bar text color (thanks @service-paradis)

### Fixes

- Fix [#2830](https://github.com/buefy/buefy/issues/2830) carousel animation refresh (thanks @Tofandel)
- Fix [#2824](https://github.com/buefy/buefy/issues/2824) background color marging when table cards (thanks @holtolee)
- Fix empty slot check in autocomplete
- Fix empty slot name in taginput (thanks @rubjo)
- Fix contextmenu event always being prevented on tooltips (thanks @adriaanmeuris)
- Fix use correct sidebar breakpoint variable (thanks @btkostner)
- Fix focused date when max date < current date (thanks @re2005)

## 0.9.2

### New features

- Add `group-label` and `group-options` prop to autocomplete and taginput
- Add support to vnode array on programmatic component using `message` prop
- Add `defaultTooltipDelay` constructor option
- Add `contextmenu` event to tooltip triggers
- Add `alt`, `src-fallback` and `error` prop to image (thanks @service-paradis)
- Add append staticClass to tooltip when `append-to-body`

### Fixes

- Fix [#2759](https://github.com/buefy/buefy/issues/2759) overlay on table when loading
- Fix [#2767](https://github.com/buefy/buefy/issues/2767) restore v-html on programmatic component (dialog, snackbar, toast, modal, loading, notification)
- Fix [#2773](https://github.com/buefy/buefy/issues/2773) remove `select-arrow-color` in order to use Bulma `input-arrow` sass variable
- Fix [#2774](https://github.com/buefy/buefy/issues/2774) datepicker weekday names by locale
- Fix [#2778](https://github.com/buefy/buefy/issues/2778) tooltip using `append-to-body` and `always` (thanks @jacenre)
- Fix [#2783](https://github.com/buefy/buefy/issues/2783) unclickable content on tooltip
- Fix [#2789](https://github.com/buefy/buefy/issues/2789) space on menu-item
- Fix [#2791](https://github.com/buefy/buefy/issues/2791) right margin on number input (thanks @user501254)
- Fix taginput default height in order to be compliant with Bulma 0.8.x breaking changes

## 0.9.1

### New features

- Add `is-expanded` class to menu item (thanks @btkostner)

### Fixes

- Fix [#2750](https://github.com/buefy/buefy/issues/2750) internal html to vdom using programmatic components
- Fix [#2751](https://github.com/buefy/buefy/issues/2751) table props index value
- Fix [#2752](https://github.com/buefy/buefy/issues/2752) incorrect base css
- Fix [#2753](https://github.com/buefy/buefy/issues/2753) field type when addons
- Fix [#2761](https://github.com/buefy/buefy/issues/2761) close tooltip when delay
- Fix indeterminate watcher in progress (thanks @service-paradis)

## 0.9.0

### Breaking changes

- **Vue.js** 2.6+ is now the minimum required version
- **Bulma** [0.8.0](https://github.com/jgthms/bulma/blob/master/CHANGELOG.md#big-update) and [0.9.0](https://github.com/jgthms/bulma/blob/master/CHANGELOG.md#090)

- **Table**, new default slot and table column syntax

From

```html
<b-table :data="myData">
    <template slot-scope="props">
        <b-table-column field="name" label="Name">
            {{ props.row.name }}
        </b-table-column>
        <b-table-column field="age" numeric label="Age">
            {{ props.row.age }}
        </b-table-column>
    </template>
</b-table>
```

To

```html
<b-table :data="myData">
    <b-table-column field="name" label="Name" v-slot="props">
        {{ props.row.name }}
    </b-table-column>
    <b-table-column field="age" label="Age">
        <template v-slot:default="props"> {{ props.row.age }} </template>
    </b-table-column>
</b-table>
```

- Add `triggers` prop and remove `hoverable` prop to dropdown
- Add placeholder option to number inputs removing default value 0 (thanks @rcoundon)
- Show `check-all` checkbox when table cards
- Refactor carousel and carousel list and removing `config` prop too (thanks @Tofandel)
- Add `position` prop and default alignment to skeleton (thanks @EmmanuelVlad)
- Replace `is-active` with `active` prop to navbar
- Replace default value of `defaultDatepickerYearsRange` constructor option from `[-100, 3]` to `[-100, 10]`
- Build with `condense` option to avoid leading/trailing whitespaces
- Remove support to `.sync` modifier on `current-page` prop of table component (you have to use `page-change` event)
- SVG:
    - `$icon-svg-width: auto !default`;
    - `$icon-svg-height: auto !default`;

- **Internationalization**, Buefy is now using Intl package to format dates and numbers A prop named `locale` which accept a BCP 47 language tag have been added to some components. The default value for this prop is `undefined` which will use the browser locale. It can affect the following components:
    - Progress:
        - Intl is used to format the displayed value
    - Rate
        - Intl is used to format the displayed score
    - Datepicker and Datetimepicker:
        - Intl is used to get month names
        - Intl is used to get week day names
        - Intl is used to format the displayed date(s)
        - Intl is used to parse the given date when `editable`
    - Timepicker, Clockpicker and Datetimepicker
        - Intl is used to get separators
        - Intl is used to format the displayed time
        - Intl is used to parse the given date when `editable`

- **Configuration**
    - `defaultTrapFocus` is now `true`. It can affect the following components:
        - Datepicker
        - Dialog
        - Dropdown
        - Modal
    - `defaultLocale`
        - Default value is `undefined`, which means it will use the user browser locale
        - It accept a string with a BCP 47 language tag, or an array of such strings (see [Unicode BCP 47 locale identifier](https://www.unicode.org/reports/tr35/tr35.html#BCP_47_Conformance)).
    - `monthNames`
        - Default value is now undefined. It will use the given locale (default to browser locale) to get localized month names
    - `dayNames`
        - Default value is now undefined. It will use the given locale (default to browser locale) to get localized day names

- Use KeyboardEvent.key instead of keyCode. It can affect the following component:
    - Taginput:
        - `remove-on-keys` default is now `["Backspace"]` instead of `[8]`
        - `confirm-key-codes` is now called `confirm-keys` and the default is `[",", "Enter"]` instead of `[13, 188]`

### New features

- **New component: Image**, [see docs](https://buefy.org/documentation/image)
- **.sync deprecated** (except of selected and checked-rows), use `v-model` but you can use `.sync` until next breaking version
- [#1953](https://github.com/buefy/buefy/issues/1953) Add promise support to dialog using `defaultPromiseProgrammatically` constructor options
- [#2553](https://github.com/buefy/buefy/issues/2553) Add trigger slot to datepicker, timepicker and datetimepicker
- [#2568](https://github.com/buefy/buefy/issues/2568) Hide content message when empty slot
- [#2577](https://github.com/buefy/buefy/issues/2577) Add `defaultStatusIcon` constructor option and `status-icon` prop to field
- Add `icon-size` prop to menu item (thanks @cyberShaw)
- Add `debounce-search` prop to table (thanks @sc0ra)
- Add `reset-on-meridian-change` to timepicker (thanks @taverasady)
- Add `close-icon ` to tag (thanks @kaangokdemir)
- Add `close-type ` to tag input (thanks @kaangokdemir)
- Add `header-class` prop to tab item and step item (thanks @Tofandel)
- Add `exponential` prop to number input (thanks @Tofandel)
- Add `defaultTabsType` and `defaultTabsExpanded` constructor options (thanks @wrabit)
- Add `create-tag` prop to taginput
- Improve handle events for customElement components (thanks @vvkk77)
- Refactor components (table, tabs, steps, carousel, etc) using provide/inject

### Fixes

- Fix XSS on programmatic components
- Fix [#1226](https://github.com/buefy/buefy/issues/1226) and [#2658](https://github.com/buefy/buefy/issues/2658) using message with fields addons and groups
- Fix [#2196](https://github.com/buefy/buefy/issues/2196) carousel v-model sync using arrow navigation buttons (thanks @Tofandel)
- Fix [#2518](https://github.com/buefy/buefy/issues/2518) set Autocomplete focus on clear
- Fix [#2584](https://github.com/buefy/buefy/issues/2584) default table sort when backend
- Fix [#2591](https://github.com/buefy/buefy/issues/2591) carousel does not continue to slide even `pause-hover` is false (thanks @Tofandel)
- Fix [#2599](https://github.com/buefy/buefy/issues/2599) disabled select and input have different colors
- Fix [#2608](https://github.com/buefy/buefy/issues/2608) taginput wrong value when `allow-duplicates` is false (thanks @nithesh247)
- Fix [#2631](https://github.com/buefy/buefy/issues/2631) table with sticky searchable column
- Fix [#2647](https://github.com/buefy/buefy/issues/2647) progress bar truncate whole number zeroes
- Fix [#2683](https://github.com/buefy/buefy/issues/2683) datepicker lost focus using arrow keys
- Fix [#2684](https://github.com/buefy/buefy/issues/2684) timepicker hour check using `unselectable-dates`
- Fix [#2639](https://github.com/buefy/buefy/issues/2639) datepicker clone before formatter
- Fix [#2706](https://github.com/buefy/buefy/issues/2706) number input steps (thanks @rcoundon)
- Fix [#2707](https://github.com/buefy/buefy/issues/2707) autocomplete index error using arrow keys
- Fix [#2725](https://github.com/buefy/buefy/issues/2725) open autocomplete when focused
- Fix [#2732](https://github.com/buefy/buefy/issues/2732) upload emit `input` when same file
- Fix [#2738](https://github.com/buefy/buefy/issues/2738) regex check when `searchable` table
- Improve datepicker a11y on older browsers ([#2641](https://github.com/buefy/buefy/issues/2641))

## 0.8.20

### New features

- Add `close-on-confirm` prop to dialog (thanks @kaangokdemir)
- Add bulma-css-vars extension to docs (thanks @wtho)

### Fixes

- Fix typo activeStep variable (thanks @speedpro)
- Fix [#2518](https://github.com/buefy/buefy/issues/2518) open autocomplete on clearable icon when `open-on-focus`

## 0.8.19

### New features

- Add `value` prop to tabs-item and steps-item
- Add `size` prop to skeleton
- Add `passive-type` prop for switch (thanks @kaangokdemir)
- [#2507](https://github.com/buefy/buefy/issues/2507) `icon-right` get higher priority than status icon on input
- [#2513](https://github.com/buefy/buefy/issues/2513) add cursor pointer to pickers when not editable

### Fixes

- Fix [#2499](https://github.com/buefy/buefy/issues/2499) remove prevent click on carousel slide
- Fix [#2501](https://github.com/buefy/buefy/issues/2501) set `type` when `vertical` on steps (thanks @service-paradis)
- Fix [#2503](https://github.com/buefy/buefy/issues/2503) searchable table column slot
- Fix [#2504](https://github.com/buefy/buefy/issues/2504) display on skeletons (thanks @EmmanuelVlad)
- Fix [#2509](https://github.com/buefy/buefy/issues/2509) keep table search filtering when data are updated (thanks @VictorCazanave)
- Fix [#2514](https://github.com/buefy/buefy/issues/2514) radio-button and checkbox-button style

## 0.8.18

### New features

- Add `message` slot to field
- Add `scrollable` and `max-height` to dropdown (thanks @franciscoh017)
- Add `rounded` prop to skeleton
- Add `mobile-mode` prop and `$steps-mobile-max-width` SCSS variable to step
- Add `expand-on-hover-fixed` prop to sidebar
- Add `expanded` prop to upload (thanks @kaangokdemir)
- Add `close-type` prop to tag (thanks @kaangokdemir)
- Add `defaultTabsAnimated` constructor options
- [#2474](https://github.com/buefy/buefy/issues/2474) Add `icon-click` event to autcomplete
- [#2487](https://github.com/buefy/buefy/issues/2487) Add native event as second parameter of `select` event on autocomplete

### Fixes

- Fix security (XSS) on message field
- Fix taginput shallow copy in watcher (thanks @lunfel)
- Fix [#2456](https://github.com/buefy/buefy/issues/2456) double message when field horizontal and multiple fields
- Fix [#2459](https://github.com/buefy/buefy/issues/2459) checkbox, radio, switch group on mobile
- Fix [#2469](https://github.com/buefy/buefy/issues/2469) keep sort during search
- Fix [#2485](https://github.com/buefy/buefy/issues/2485) datepicker and timepicker default shadow when not editable
- Fix [#2489](https://github.com/buefy/buefy/issues/2489) dropdown item padding on mobile when `has-link`
- Fix [#2493](https://github.com/buefy/buefy/issues/2493) clean hovered on select option (autocomplete and taginput)

## 0.8.17

### New features

- Add types to ConfigProgrammatic

### Fixes

- Fix [#2438](https://github.com/buefy/buefy/issues/2438) create modal content only when is active

## 0.8.16

### New features

- **New component: Skeleton**, [see docs](https://buefy.org/documentation/skeleton)
- Add `destroy-on-hide` prop to modal
- Add `searchable` slot to table (thanks @service-paradis)
- Add `icon-right` prop to autocomplete
- Add `vertical` and `rounded` props to steps (thanks @service-paradis)
- Add `step` prop to step item (thanks @service-paradis)
- Add `card-layout` prop to table
- Add `is-row-selectable` prop to table

### Fixes

- Fix icon type to account for colors that are hyphenated (thanks @BrauBeast)
- Fix width of options menu when autocomplete on taginput
- Fix [#2156](https://github.com/buefy/buefy/issues/2156) focus on tag remove
- Fix [#2211](https://github.com/buefy/buefy/issues/2211) check only one tab selected at once (thanks @service-paradis)
- Fix [#2328](https://github.com/buefy/buefy/issues/2328), [#2358](https://github.com/buefy/buefy/issues/2358) slider resize (thanks @service-paradis)
- Fix [#2364](https://github.com/buefy/buefy/issues/2364) close sidebar when is not overlay
- Fix [#2371](https://github.com/buefy/buefy/issues/2371) clean hovered after select
- Fix [#2381](https://github.com/buefy/buefy/issues/2381) label-position when position is right
- Fix [#2425](https://github.com/buefy/buefy/issues/2425) reactive data on carousel list

## 0.8.15

### Fixes

- Fix check whitelist on fixed sidebar
- Fix static sidebar on esc key

## 0.8.14

### New features

- **New component: Sidebar**, [see docs](https://buefy.org/documentation/sidebar)
- Add `append-to-body` prop to dropdown, autocomplete, datepicker, timepicker and datetimepicker
- Add `dropdown-position` prop to dropdown
- Add `collapsible` prop to navbar dropdown

### Fixes

- Fix switch elastic animation for non-rounded (thanks @service-paradis)
- Fix [#1666](https://github.com/buefy/buefy/issues/1666) native validation on datepicker
- Fix [#2317](https://github.com/buefy/buefy/issues/2317) default icon prev and next (thanks @service-paradis)
- Fix [#2325](https://github.com/buefy/buefy/issues/2325) native validation on autocomplete
- Fix [#2336](https://github.com/buefy/buefy/issues/2336) animation on tabs when vertical (top - bottom)

## 0.8.13

### New features

- Add `selected` slot to taginput
- Add `scrollable` prop to table
- Add `sticky` prop to table column
- Add `cell-class` and `header-class` prop to table column
- Add `height` prop to table
- Add `filters-event` prop to table
- Add slide animation to menu item and in the core code
- Improve accessibility to datepicker (thanks @service-paradis)
- [#2269](https://github.com/buefy/buefy/issues/2269) Add `bigger-slider-focus` prop to slider (thanks @melogustavo)
- [#2290](https://github.com/buefy/buefy/issues/2290) Add `activable` prop to menu
- [#2308](https://github.com/buefy/buefy/issues/2308) Add `max-height` prop to autocomplete

### Fixes

- Fix datepicker clearing selected array in the first selection when `multiple`
- Fix [#2195](https://github.com/buefy/buefy/issues/2195) switch transition on Safari (thanks @bender-a)
- Fix [#2205](https://github.com/buefy/buefy/issues/2205) datepicker table rendering on Safari (thanks @bender-a)
- Fix [#2236](https://github.com/buefy/buefy/issues/2236) table performance on destroy
- Fix [#2257](https://github.com/buefy/buefy/issues/2257) button with `icon` and without default slot
- Fix [#2262](https://github.com/buefy/buefy/issues/2262) numberinput custom icons
- Fix [#2270](https://github.com/buefy/buefy/issues/2270) taginput when remove a tag on mobile
- Fix [#2272](https://github.com/buefy/buefy/issues/2272) check input ref before to focus (thanks @bender-a)
- Fix [#2273](https://github.com/buefy/buefy/issues/2273) end animation on dropdown
- Fix [#2292](https://github.com/buefy/buefy/issues/2292) sticky header using subheading
- Fix [#2293](https://github.com/buefy/buefy/issues/2293) focus on icon click when type "textarea"

## 0.8.12

### New features

- Add `sticky-header` prop to table

### Fixes

- Fix [#2254](https://github.com/buefy/buefy/issues/2254) button with icon in the default slot
- Fix [#2250](https://github.com/buefy/buefy/issues/2250) taginput option item when autocomplete without slot

## 0.8.11

### New features

- Add multi column sorting to table (thanks @suneab)
- Add `clearable` prop to autocomplete (thanks @melogustavo)
- Add `icon-right` prop to input (thanks @melogustavo)
- Add `tag` slot to taginput (thanks @jacobgoh101)
- Add `tz-offset` prop to datepicker (thanks @zedrdave)
- Add `repeat` prop to carousel (thanks @GerryWilko)
- Add `icon` prop to nofitication and message (thanks @service-paradis)
- Add `multiline` prop to tabs
- Add aria attributes to dropdown (thanks @mariusj)

### Fixes

- Fix missing export taginput component
- Fix prevent table thead jumping when sorting is changed
- Fix [#2152](https://github.com/buefy/buefy/issues/2152) tab-item rendering using header slot (thanks @service-paradis)
- Fix [#2153](https://github.com/buefy/buefy/issues/2153) text overflow to progress bar (thanks @service-paradis)
- Fix [#2157](https://github.com/buefy/buefy/issues/2157) carousel when `autoplay` and no pause
- Fix [#2160](https://github.com/buefy/buefy/issues/2160) remove body classes of navbar on destroy
- Fix [#2185](https://github.com/buefy/buefy/issues/2185) taginput when over maxtags
- Fix [#2187](https://github.com/buefy/buefy/issues/2187) taginput rendering when `attached` and over maxtags
- Fix [#2189](https://github.com/buefy/buefy/issues/2189) 'undefined' on carousel (thanks @service-paradis)
- Fix [#2190](https://github.com/buefy/buefy/issues/2190) remove margin when not exists text on button
- Fix [#2191](https://github.com/buefy/buefy/issues/2191) navbar dropdown close on click when hoverable
- Fix [#2216](https://github.com/buefy/buefy/issues/2216) menu item warning
- Fix [#2217](https://github.com/buefy/buefy/issues/2217) percentage calc on progress bar (thanks @service-paradis)
- Fix [#2219](https://github.com/buefy/buefy/issues/2219) field label when position is `inside` and add-on
- Fix [#2227](https://github.com/buefy/buefy/issues/2227) double blur event emitted by pickers
- Fix [#2228](https://github.com/buefy/buefy/issues/2228) check if the row is checkable before unchecking it (thanks @service-paradis)
- Fix [#2240](https://github.com/buefy/buefy/issues/2240) check ref datetimepicker on mount when `mobile`

## 0.8.10

### New features

- Improve rendering performance on table
- Add `focus`and `blur` event on datetimepicker
- Add `animation` prop to notification (thanks @service-paradis)
- Add `trap-focus` prop to datepicker (thanks @service-paradis)
- Add `hour-increment` prop to timepicker (thanks @LeoMouyna)
- Add `backend-filtering` prop and `filters-change` event to table (thanks @zeljkokalezic)

### Fixes

- Fix [#1473](https://github.com/buefy/buefy/issues/1473) tooltip z-index (lower than modal) (thanks @rolandschuetz)
- Fix [#1889](https://github.com/buefy/buefy/issues/1889) add body padding for fixed spaced navbar (thanks @a-kriya)
- Fix [#2109](https://github.com/buefy/buefy/issues/2109) disabled button (thanks @service-paradis)
- Fix [#2114](https://github.com/buefy/buefy/issues/2114) limit the select options of month in Datepicker with `min-date` and `max-date` (thanks @service-paradis)
- Fix [#2121](https://github.com/buefy/buefy/issues/2121) fix tabs warning when items aren't already visible (thanks @service-paradis)
- Fix [#2133](https://github.com/buefy/buefy/issues/2133) table colspan when `detailed` and hidden icon (thanks @rolandschuetz)
- Fix [#2135](https://github.com/buefy/buefy/issues/2135) keep open taginput on add/remove when `open-on-focus`
- Fix [#2141](https://github.com/buefy/buefy/issues/2141) taginput using sortablejs

## 0.8.9

### New features

- Add `infinite-scroll` prop to autocomplete and taginput (thanks @mateuswetah)
- Add scss variables to loading and snackbar (thanks @service-paradis)
- Add range start and end events to datepicker (thanks @lunfel)
- Add `close` event to notification, snackbar and toast (thanks @service-paradis)
- Add new props to carousel and `carousel-list` (thanks @apolokaklab)
- Add `aria-role` prop to snackbar (thanks @service-paradis)
- Remove Vue import and registration of Vue instance (thanks @afwn90cj93201nixr2e1re)
- [#2075](https://github.com/buefy/buefy/issues/2075) Add `focusable` prop to datepicker
- [#2085](https://github.com/buefy/buefy/issues/2085) Add `blur` event on picker close

### Fixes

- Fix taginput when autocomplete without template
- Fix default modal background color (thanks @francoism90)
- Fix [#1387](https://github.com/buefy/buefy/issues/1387) maintain tabitems/stepitems order (thanks @service-paradis)
- Fix [#2023](https://github.com/buefy/buefy/issues/2023) `increment-minutes` and `increment-seconds` props to timepicker (thanks @GerryWilko)
- Fix [#2037](https://github.com/buefy/buefy/issues/2037) datepicker selection when multiple
- Fix [#2049](https://github.com/buefy/buefy/issues/2049) indicator style name 'is-boxs' -> 'is-boxes' (thanks @apolokaklab)
- Fix [#2062](https://github.com/buefy/buefy/issues/2062) align last tag on taginput with maxtags (thanks @andrei-dracea)
- Fix [#2093](https://github.com/buefy/buefy/issues/2093) `trap-focus` on programmatic modal (thanks @service-paradis)

## 0.8.8

### New features

- Add `subheadings` prop/slot to table (thanks @arambert)
- Add `container` prop to dialog (thanks @service-paradis)
- Add touch events to carousel on mobile

### Fixes

- Fix custom icon pack improving merge internal function (thanks @service-paradis)
- Fix [#2006](https://github.com/buefy/buefy/issues/2006) tabs when nested each other (thanks @service-paradis)

## 0.8.7

### New features

- **New component: Carousel**, [see docs](https://buefy.org/documentation/carousel) (thanks @apolokaklab)
- Add `controls` prop to number input (thanks @afwn90cj93201nixr2e1re)
- Add `accordion` prop to menu
- Add `icon-click` event to input (thanks @service-paradis)
- Add multiple support to Datepicker when type is `month`
- Add more customization variables for dropdown and loading (thanks @HugoHeneault)
- Add more customization variables for datepicker (thanks @service-paradis)
- Add `defaultDatepickerMobileModal` constructor option (thanks @ievhen-soloviov)
- [#2000](https://github.com/buefy/buefy/issues/2000) Add `time-creator` prop to timepicker

### Fixes

- Fix IE compatibility using multiple datepicker
- Fix datetimepicker ignores expanded prop (thanks @cypressious)
- Fix disabled checkbox in table (thanks @yxngl)
- Fix page number count when filtering data (thanks @yxngl)
- Fix placeholder to datetimepicker (thanks @yxngl)
- Fix [#1812](https://github.com/buefy/buefy/issues/1812) extending a component
- Fix [#1909](https://github.com/buefy/buefy/issues/1909), [#1902](https://github.com/buefy/buefy/issues/1902), [#1898](https://github.com/buefy/buefy/issues/1898) issues on searchable table column (thanks @dauriata and @service-paradis)
- Fix [#1951](https://github.com/buefy/buefy/issues/1951) modal a11y improvements (thanks @service-paradis)
- Fix [#1963](https://github.com/buefy/buefy/issues/1963) erase numberinput value
- Fix [#1972](https://github.com/buefy/buefy/issues/1972) using min and max native datepicker and timepicker props
- Fix [#1986](https://github.com/buefy/buefy/issues/1986) setting 00:00 on datetimepicker

## 0.8.6

### New features

- **New component: Datetimepicker**, [see docs](https://buefy.org/documentation/datetimepicker)
- Add `searchable` prop to table column (thanks @robertmarney, @tonystonee, @quadra-diffusion)
- Add `expanded` prop to radio button (thanks @saaso)
- Add `expanded` prop to checkbox button (thanks @saaso)
- Add `multiple` prop to datepicker (thanks @jamenamcinteer)
- Add `vertical` prop to tabs (thanks @service-paradis)
- Add `defaultButtonRounded` constructor option (thanks @bohdan-prylutskyi)
- Add `mobile-burger` prop to navbar (thanks @service-paradis)
- Add `v-on:listeners` to navbar item
- Add `expanded` prop to button (thanks @service-paradis)
- Add a slot for overriding navigation to steps (thanks @service-paradis)
- Add more customization variables to checkbox (thanks @HugoHeneault)
- Add new SCSS variables to toast, snackbar and icon (thanks @service-paradis)
- Improve accessibility to modal (thanks @service-paradis)
- Enable to set a custom width (%, ...) to table column (thanks @druppy)

### Fixes

- Fix [#1834](https://github.com/buefy/buefy/issues/1834) datepicker on ios mobile (thanks @bohdan-prylutskyi)
- Fix [#1875](https://github.com/buefy/buefy/issues/1875) datepicker disabled style
- Fix [#1883](https://github.com/buefy/buefy/issues/1883) `date-parser` function when range
- Fix taginput style when maxtags and using `label-position` prop on field

## 0.8.5

### New features

- **New component: Rate**, [see docs](https://buefy.org/documentation/rate) (thanks @apolokaklab)
- [#1706](https://github.com/buefy/buefy/issues/1706) Add `trap-focus` prop to modal, dialog and dropdown (thanks @service-paradis)
- [#1775](https://github.com/buefy/buefy/issues/1775) Add `expanded` prop to dropdown
- Add `custom-formatter` prop to slider (thanks @yxngl)
- Add `position` prop to collapse

### Fixes

- Fix [#1286](https://github.com/buefy/buefy/issues/1286) taginput close when autocomplete (thanks @wrabit)
- Fix [#1784](https://github.com/buefy/buefy/issues/1784) navbar navigation on mobile reverting [#1743](https://github.com/buefy/buefy/issues/1743)
- Fix [#1780](https://github.com/buefy/buefy/issues/1780) alignment using h1 tag on steps (thanks @service-paradis)
- Fix [#1786](https://github.com/buefy/buefy/issues/1786) icons warning for vue-fontawesome (thanks @service-paradis)
- Fix [#1814](https://github.com/buefy/buefy/issues/1814) set `icon-pack` pagination using table (thanks @service-paradis)
- Fix [#1821](https://github.com/buefy/buefy/issues/1821) datepicker reset using empty array when `range`

## 0.8.4

### New features

- Add style props (`is-boxed`, etc) to navbar and navbarcomponent
- Add pagination buttons customization (thanks @service-paradis)
- Improve accessibility for menu (thanks @mateuswetah)

### Fixes

- Fix build using import individual components
- Fix [#1717](https://github.com/buefy/buefy/issues/1717) notification margin when `queue` is false and `position` is bottom-(right/left) (thanks @service-paradis)
- Fix [#1741](https://github.com/buefy/buefy/issues/1741) toggle on navbar dropdown
- Fix [#1743](https://github.com/buefy/buefy/issues/1743) add check outside click on navbar brand (thanks @wanxe)
- Fix [#1744](https://github.com/buefy/buefy/issues/1744) icon component using vue-fontawesome
- Fix [#1748](https://github.com/buefy/buefy/issues/1748) progressbar style on IE when indeterminate (thanks @service-paradis)
- Fix [#1761](https://github.com/buefy/buefy/issues/1761) grouped/addons size with `inside` position label (thanks @service-paradis)
- Fix [#1773](https://github.com/buefy/buefy/issues/1773) numberinput issues with groups and addons (thanks @service-paradis)

## 0.8.3

### New features

- Add `customIconPacks` constructor option to use custom icon packs (thanks @service-paradis)
- Add `can-close` prop to dropdown (thanks @service-paradis)
- Add `close-on-click` prop to form navbar (thanks @wanxe)
- Add `icon-prev` and `icon-next` props to datepicker, steps and pagination (thanks @service-paradis)
- Add `lazy` prop to slider (thanks @yxngl)
- Add `dragging`, `dragstart` and `dragend` events to slider (thanks @yxngl)
- Add `setValidity` method to form components (thanks @GerryWilko)
- Add `hours-label` and `minutes-label` props to clockpicker
- Improve steps look on mobile (thanks @service-paradis)
- [#1677](https://github.com/buefy/buefy/issues/1677) Add `wrapper-class` prop to navbar (thanks @wanxe)
- [#1712](https://github.com/buefy/buefy/issues/1712) Add navbardropdown component

### Fixes

- Fix selection UI to datepicker when empty range
- Fix slider style for IE 11 (thanks @yxngl)
- Fix `default-minutes` and `default-seconds` props when value is 0
- Fix pagination compatibility using IE 11 (thanks @service-paradis)
- Fix set active menu item on click when tag is `router-link`
- Fix navbar adding incorrect class to body when fixed at top/bottom (thanks @Silvea12)
- Fix datepicker height using different size, it'll show always 6 weeks for each month
- Fix [#1646](https://github.com/buefy/buefy/issues/1646) navbar item when tag prop is `router-link` (thanks @wanxe)
- Fix [#1648](https://github.com/buefy/buefy/issues/1648) modal becomes clipped using switch (thanks @yxngl)
- Fix [#1670](https://github.com/buefy/buefy/issues/1670) simple upload on IE 11
- Fix [#1678](https://github.com/buefy/buefy/issues/1678) show autocomplete option when value is 0
- Fix [#1679](https://github.com/buefy/buefy/issues/1679) hide navbar on click when mobile (thanks @wanxe)
- Fix [#1686](https://github.com/buefy/buefy/issues/1686) disable timepicker hour if no enabled minutes available (thanks @philnee)

## 0.8.2

- Add range selection using `range` prop to datepicker (thanks @afifsohaili)

### Fixes

- Fix [#1624](https://github.com/buefy/buefy/issues/1624) autosizing slider into container (thanks @yxngl)
- Fix [#1625](https://github.com/buefy/buefy/issues/1625) Buefy global name in UMD format
- Fix [#1626](https://github.com/buefy/buefy/issues/1626) include CSS files as side effects (thanks @modularcoder)

## 0.8.1

### New features

Add `show-week-number` prop to datepicker (thanks @quadra-diffusion)

### Fixes

- Fix navbar internal implementation (thanks @wanxe)
- Fix field component when slot is empty
- Revert breaking change `v-on:$listeners` to internal native select of select
- Fix [#1616](https://github.com/buefy/buefy/issues/1616) upload check on change when single (thanks @yxngl)
- Fix [#1619](https://github.com/buefy/buefy/issues/1619) incorrect minute display format for 12 hour using timepicker
- Fix [#1620](https://github.com/buefy/buefy/issues/1620) navbar SSR support

## 0.8.0

### Breaking changes

- Change path to import individual components, like:

```javascript
import { Table } from "buefy";
Vue.use(Table);
```

- Change path to import components to use outside main vue instance, like:

```javascript
// see Toast, Snackbar, Modal, Dialog, Loading and Notification doc pages for more examples
import { ToastProgrammatic as Toast } from "buefy";
Toast.open("Toasty!");
```

- Fix [#1268](https://github.com/buefy/buefy/issues/1268) add `$buefy` namespace for each programmatic components

```javascript
// see Toast, Snackbar, Modal, Dialog, Loading and Notification doc pages for more examples
this.$buefy.toast.open("Toasty!");
```

- Fix [#1137](https://github.com/buefy/buefy/issues/1137) hide hoverable dropdown menu after click
- Fix [#1529](https://github.com/buefy/buefy/issues/1529) pagination ellipsis behavior (thanks @service-paradis)
- Fix [#1550](https://github.com/buefy/buefy/issues/1550) improve the default behavior for clickable steps (thanks @service-paradis)
- Fix [#1586](https://github.com/buefy/buefy/issues/1586) focus issue to radio, checkbox and switch (thanks @yxngl)
- Add `v-on:$listeners` to internal native select of select component
- Remove `span` around default b-table-column slot (thanks @service-paradis)

### New features

- **New component: Slider**, [see docs](https://buefy.org/documentation/slider) (thanks @yxngl)
- **New component: Navbar**, [see docs](https://buefy.org/documentation/navbar) (thanks @wanxe)
- **New component: Progress Bar**, [see docs](https://buefy.org/documentation/progress) (thanks @service-paradis)
- Improve to tree shaking using ESM format
- Add `header` slot to table column
- Add `defaultTooltipDelay` constructor option (thanks @service-paradis)
- Add `sort-icon` and `sort-icon-size` props to table (@modularcoder)
- Add `default-minutes` and `default-seconds` to timepicker
- Add `focusable` prop to dropdown (thanks @service-paradis)
- Add `mouseenter ` and `mouseleave` events to table (thanks @afm-sayem)
- Add `rounded` and `outlined` prop to switch (thanks @service-paradis)
- Add `aria-close-label` prop to taginput (thanks @yxngl)
- Add `has-counter` prop to taginput (thanks @dejangeci)

### Fixes

- Fix [#1541](https://github.com/buefy/buefy/issues/1541) emit `input` event when change step (thanks @service-paradis)
- Fix [#1544](https://github.com/buefy/buefy/issues/1544) years select datepicker when max/min being passed
- Fix [#1565](https://github.com/buefy/buefy/issues/1565) datepicker programmatically on mobile
- Fix [#1576](https://github.com/buefy/buefy/issues/1576) label-position prop using numberinput component (thanks @service-paradis)
- Fix [#1591](https://github.com/buefy/buefy/issues/1591) datepicker on mobile using different timezone
- Fix issues on delete last selected element and on reset upload (thanks @it-fm)

## 0.7.10

- Fix [#1536](https://github.com/buefy/buefy/issues/1536) build error using Sass customization
- Fix menu component example on codepen and/or simple html page

## 0.7.9

### New features

- **New component: Menu**, [see docs](https://buefy.org/documentation/menu)
- Add `custom-class` prop to modal (thanks @CobraClutch)
- Add `delay` prop to tooltip (thanks @service-paradis)
- Add `checkbox-position` prop to table (thanks @service-paradis)
- Add `pagination-position` prop to table (thanks @service-paradis)

### Fixes

- Fix build errors using typescript and return type of snackbar and notification
- Fix upload on iOS
- Fix native timepicker when `enable-seconds`
- Fix [#1515](https://github.com/buefy/buefy/issues/1515) toggle datepicker programmatically
- Fix [#1516](https://github.com/buefy/buefy/issues/1516) month picker on iOS
- Fix [#1526](https://github.com/buefy/buefy/issues/1526) timepicker default parser

## 0.7.8

### New features

- **New component: Steps**, [see docs](https://buefy.org/documentation/steps) (thanks @service-paradis)
- Add `label-position` prop to field
- Add `full-screen` prop to modal
- Add `enable-seconds` prop to timepicker
- Add `years-range`, `nearby-month-days`, `nearby-selectable-month-days` prop to datepicker

### Fixes

- Fix timepicker and clockpicker force new Date object on `input` event
- Fix [#1450](https://github.com/buefy/buefy/issues/1450) clockpicker rounded style (thanks @atinybeardedman)
- Fix [#1455](https://github.com/buefy/buefy/issues/1455) margins to taginput (thanks @francoism90)
- Fix [#1460](https://github.com/buefy/buefy/issues/1460) long press click on plus/minus buttons to numberinput
- Fix [#1462](https://github.com/buefy/buefy/issues/1462) table column width when a column is toggled invisible and visible again (thanks @service-paradis)
- Fix [#1469](https://github.com/buefy/buefy/issues/1469) `use-html5-validation` prop to numberinput
- Fix [#1470](https://github.com/buefy/buefy/issues/1470) override `label-weight` Bulma variable
- Fix [#1480](https://github.com/buefy/buefy/issues/1480) cancelling long press on Chromium (thanks @yxngl)

## 0.7.7

### New features

- **Update Bulma to 0.7.5**
- **Datepicker improved**: add month picker, [see docs](https://buefy.org/documentation/datepicker)
- Add `header-checkable` prop to table
- Add `toggle` method to datepicker
- Add `defaultDropdownMobileModal` constructor option
- Add `validation-message` prop to input (thanks @jankeesvw)
- [#1424](https://github.com/buefy/buefy/issues/1424) Prevent close on click when `multiple` dropdown

### Fixes

- Fix [#1150](https://github.com/buefy/buefy/issues/1150) dropdown z-index on mobile
- Fix [#1418](https://github.com/buefy/buefy/issues/1418) timepicker and clockpicker `input` event emit
- Fix [#1429](https://github.com/buefy/buefy/issues/1429) datepicker and timepicker exclusive opening
- Fix [#1433](https://github.com/buefy/buefy/issues/1433) timepicker default formatter and parser

## 0.7.6

### New features

- Add `label` slot to field (thanks @yxngl)
- Add `footer` slot to autocomplete (thanks @LeoMouyna)
- Add `open-on-focus` prop and improved accessibility for timepicker and clockpicker
- Add `multiple` prop to dropdown

### Fixes

- Fix [#817](https://github.com/buefy/buefy/issues/817) radio button off-center issue
- Fix [#1347](https://github.com/buefy/buefy/issues/1347), [#1361](https://github.com/buefy/buefy/issues/1361) datepicker v-model and initial toggle
- Fix [#1351](https://github.com/buefy/buefy/issues/1351) tabs `is-disabled` css rule
- Fix [#1352](https://github.com/buefy/buefy/issues/1352) numberinput when empty string
- Fix [#1382](https://github.com/buefy/buefy/issues/1382) numberinput layout
- Fix [#1390](https://github.com/buefy/buefy/issues/1390) missing prop to dialog type
- Fix [#1402](https://github.com/buefy/buefy/issues/1402) radio button on IE11 (thanks @timEulitz)

## 0.7.5

### New features

- **New component: Numberinput**, [see docs](https://buefy.org/documentation/numberinput)
- **Loading improved**: can show a custom content, [see docs](https://buefy.org/documentation/loading)
- Add `destroy-on-hide` prop to tabs
- Add `custom-detail-row` prop to table (thanks @EvanBarbour3)
- Add `open-on-focus` prop and improved accessibility for datepicker (thanks @imfaber)

### Fixes

- Fix [#1320](https://github.com/buefy/buefy/issues/1320) space keydown on Firefox to checkbox and switch
- Fix [#1325](https://github.com/buefy/buefy/issues/1325) input emit to upload
- Enable native timepicker to clockpicker when `mobile-native` (default `true`)
- Fix clockpicker docs and input size
- Fix upload opening in IE 11

## 0.7.4

### New features

- **New component: Button**, [see docs](https://buefy.org/documentation/button)
- **New component: Clockpicker**, [see docs](https://buefy.org/documentation/clockpicker) (thanks @SharpSeeEr)
- **Notification improved**: can show a notification programmatically, [see docs](https://buefy.org/documentation/notification)
- Add `custom-formatter` prop to autocomplete
- Add `draggable` prop to table (thanks @suneab)
- Improve accessibility for notification, message and pagination (thanks @mateuswetah)

### Fixes

- [#956](https://github.com/buefy/buefy/issues/956) Fix hidden overflow on tabs (thanks @Baggs)
- [#1246](https://github.com/buefy/buefy/issues/1246) Fix Cleave.js example using Vue 2.6.x (thanks @yxngl)
- [#1251](https://github.com/buefy/buefy/issues/1251) Fix Datepicker closing when page back to `min-date` month
- [#1257](https://github.com/buefy/buefy/issues/1257) Fix Datepicker slow/freeze on big year input
- [#1282](https://github.com/buefy/buefy/issues/1282) Fix Datepicker event display wich have a time set (thanks @DonNicoJs)
- [#1290](https://github.com/buefy/buefy/issues/1290) Fix double click event for CheckBox(Button) and Radio(Button) (thanks @yxngl)
- Fix tabindex on switch (thanks @yxngl), radio (thanks @Sacmanxman2) and checkbox

## 0.7.3

### New features

- **Update Bulma to 0.7.4**
- Add `required` prop to radio-button and checkbox-button
- Add `defaultModalCanCancel` constructor options (thanks @quimarche)
- Add `typing` event to autocomplete (thanks @adrlen)
- Add `native-autocomplete` prop to taginput
- Add support to [Font Awesome SVG component](https://www.npmjs.com/package/@fortawesome/vue-fontawesome) (thanks @rhwilr)
- Add `custom-key-row` prop to table
- Add `defaultToastPosition` and `defaultSnackbarPosition` constructor options
- Improve accessibility for collapse and dropdown (thanks @mateuswetah)
- Revert tab as confirm key code to taginput
- [#1233](https://github.com/buefy/buefy/issues/1233) Change left margin to right margin when spacing nested fields (thanks @yxngl)

### Fixes

- [#1177](https://github.com/buefy/buefy/issues/1177) Fix IE/Edge datepicker content size
- [#1216](https://github.com/buefy/buefy/issues/1216) Fix reset v-model when upload cancel
- [#1219](https://github.com/buefy/buefy/issues/1219) Fix modal `width` prop (thanks @yxngl)

## 0.7.2

### New features

- Add `header` autocomplete slot to taginput
- Add `required` prop to switch
- Add `mobile-sort-placeholder` prop to table
- Add `contextmenu` event to table (thanks @gps-dev)
- Add `show-detail-icon` prop to table and toggle row detail programmatically (thanks @omer2500)
- Add `use-html5-validation` prop to form components and `defaultUseHtml5Validation` constructor options (thanks @lukio3)
- [#1164](https://github.com/buefy/buefy/issues/1164) Disable selecting row on checkbox click when table is `checkable`

### Fixes

- Fix taginput when `allow-new` is enabled
- Fix pagination order when simple
- [#1126](https://github.com/buefy/buefy/issues/1126) Fix init sort using columns table prop
- [#898](https://github.com/buefy/buefy/issues/898), [#1154](https://github.com/buefy/buefy/issues/1154) Fix browser autocomplete using multiple fields

## 0.7.1

### New features

- **Update Bulma to 0.7.2**
- Add `indeterminate` prop to checkbox (thanks @guanzo)
- [#1029](https://github.com/buefy/buefy/issues/1029) Upgrade vue-test-utils to latest version (thanks @lordfuoco)
- [#1065](https://github.com/buefy/buefy/issues/1065) Add tab as confirm key code to taginput (thanks @williamabbott)
- [#1083](https://github.com/buefy/buefy/issues/1083) Add `date-creator` prop to datepicker (thanks @jonagoldman)

### Fixes

- [#1024](https://github.com/buefy/buefy/issues/1024) Fix upload SSR support
- [#1027](https://github.com/buefy/buefy/issues/1027) Fix `icon-pack` prop when individual components
- [#1040](https://github.com/buefy/buefy/issues/1040) Fix prevent radio with multi-line text from shrinking (thanks @rhwilr)
- [#1067](https://github.com/buefy/buefy/issues/1067) Fix IE 11 UI switch (thanks @patrickabkarian)
- [#1072](https://github.com/buefy/buefy/issues/1072) Fix sorting boolean fields

## 0.7.0

### Breaking changes

- Change path to import components to use outside main vue instance, like:

```javascript
// see Toast, Snackbar, Modal and Dialog doc pages for more examples
import { Toast } from "buefy/dist/components/toast";
Toast.open("Toasty!");
```

- Upload component accepts a single `File` and `Array<File>` when multiple as `v-model`
- Rename `readonly` to `editable` on datepicker and timepicker (now just use the prop without false value)
- **Removed Panel component**, it was deprecated since 0.5.3

### New features

- Add `closable` prop to taginput (thanks @adrlen)
- [#970](https://github.com/buefy/buefy/issues/970) Add Object type to `type` prop of field and icon

### Fixes

- Updated timepicker style (it's a little smaller now)
- [#992](https://github.com/buefy/buefy/issues/992) Fix table header disappear with pagination
- [#999](https://github.com/buefy/buefy/issues/999) Fix `size` prop to datepicker and timepicker

## 0.6.7

### New features

- **Table improved**: can change columns dynamically
- Add `auto-close` and `duration` props to message and notification
- Add `allow-duplicates` prop to taginput
- Add `required` prop to radio and checkbox
- Add `defaultInputHasCounter` constructor options

### Fixes and changes

- [#839](https://github.com/buefy/buefy/issues/839) Fix `icon-pack` from icon to be reactive
- [#840](https://github.com/buefy/buefy/issues/840) Fix loading position to tagInput (thanks @adrlen)
- [#852](https://github.com/buefy/buefy/issues/852) Fix label class to field when horizontal
- [#872](https://github.com/buefy/buefy/issues/872) Fix datepicker default formatter
- [#895](https://github.com/buefy/buefy/issues/895) Fix loading overlay when not in full page (thanks @adrlen)
- [#927](https://github.com/buefy/buefy/issues/927) Fix autocomplete when option text is too long (thanks @8bu)
- [#948](https://github.com/buefy/buefy/issues/948) Fix switch when multi line text (thanks @rhwilr)

## 0.6.6

### New features

- **Update Bulma to 0.7.1**
- Add `header` slot to autocomplete
- Add `type` prop to checkbox and radio
- Add `on-paste-separators` and `before-adding` props to tagInput
- [#830](https://github.com/buefy/buefy/issues/830) Add `ellipsis` prop to tagInput and tag components

### Fixes and changes

- [#746](https://github.com/buefy/buefy/issues/746) Fix default `dateFormatter` function to datepicker
- [#755](https://github.com/buefy/buefy/issues/755) Fix arrow centered when table detail (thanks @wanxe)
- [#787](https://github.com/buefy/buefy/issues/787) Fix type in horizontal field when message is empty
- [#814](https://github.com/buefy/buefy/issues/814) Reset scroll to modal before destroy
- [#481](https://github.com/buefy/buefy/issues/481) Fix tagInput height to match other inputs

## 0.6.5

- Revert some changes on Checkbox, CheckboxButton, Radio, RadioButton, Select and Switch, working as before now
- [#711](https://github.com/buefy/buefy/issues/711) Fix click event to switch (thanks @adrlen)
- [#712](https://github.com/buefy/buefy/issues/712) Fix SSR support (thanks @anteriovieira)
- [#719](https://github.com/buefy/buefy/issues/719) Fix `header` slot to tabItem
- [#718](https://github.com/buefy/buefy/issues/718) Fix `changeMonth` and `changeYear` events to datepicker in `change-month` and `change-year`
- [#727](https://github.com/buefy/buefy/issues/727) Fix upload check file
- [#730](https://github.com/buefy/buefy/issues/730) Fix field with addons not updating on re-render (tanks @arlen)

## 0.6.4

### New features

- **Add nuxt-buefy on docs**, [see here](https://buefy.org/documentation/start) (thanks @anteriovieira)
- Add `indefinite` prop to snackbar
- Add `header` slot to datepicker
- Add `header` slot to tabItem
- [#485](https://github.com/buefy/buefy/issues/485) Add `custom-class` prop to field (thanks @docnoe)
- [#509](https://github.com/buefy/buefy/issues/509) Add autocomplete slot support to taginput (thanks @gkinsman)
- [#581](https://github.com/buefy/buefy/issues/581) Add `is-row-checkable` prop to table (thanks @jvmonjo)
- [#602](https://github.com/buefy/buefy/issues/602) Add `changeMonth` and `changeYear` events to datepicker
- [#604](https://github.com/buefy/buefy/issues/604) Add `remove-on-keys` prop to taginput, allowing to remove last tag (thanks @adrlen)
- [#609](https://github.com/buefy/buefy/issues/609) Add `is-full-page` prop to loading, to limit it to its container (thanks @adrlen)
- [#610](https://github.com/buefy/buefy/issues/610) Add `visible` prop to tabItem
- [#644](https://github.com/buefy/buefy/issues/644) Add `clear-on-select` prop to autocomplete (thanks @raniesantos)
- [#645](https://github.com/buefy/buefy/issues/645) Add `selectable-dates` prop to datepicker (thanks @pip63)
- [#682](https://github.com/buefy/buefy/issues/682) Add `has-detailed-visible` prop to table (thanks @wanxe)
- [#687](https://github.com/buefy/buefy/issues/687) Add `focus-on` prop to dialog

### Fixes and changes

- [#576](https://github.com/buefy/buefy/issues/576) Fix upload check file type
- [#586](https://github.com/buefy/buefy/issues/586) Fix dropdown change event
- [#593](https://github.com/buefy/buefy/issues/593) Fix timepicker update only time of Date object
- [#599](https://github.com/buefy/buefy/issues/599) Fix `on-cancel` prop to dialog, get called when clicking confirm
- [#648](https://github.com/buefy/buefy/issues/648) Fix dropdown emit change event (thanks @adrlen)
- [#670](https://github.com/buefy/buefy/issues/670) Fix tabs emit change event (thanks @adrlen)
- [#686](https://github.com/buefy/buefy/issues/686) Remove 'is-light' color to cancel button of dialog

## 0.6.3

### New features

- **New extension: Sortable.js**, [see here](https://buefy.org/extensions/sortablejs)
- **Update Bulma to 0.6.2**
- **Add Font Awesome 5 support** (http://fontawesome.com/)
- Add `columns` prop to table, you can now pass an array instead of adding scoped slots (for simple tables)
- Add `rounded` prop to Input, Select, Autocomplete, Datepicker and Timepicker, Pagination
- Add "is-toggle-rounded" type to Tabs
- Add `open` prop to collapse `trigger` slot
- Add `native` prop to upload
- [#222](https://github.com/buefy/buefy/issues/222) Add `open-on-focus` prop to autocomplete (good to simulate a select element)
- [#482](https://github.com/buefy/buefy/issues/482) Add `allow-new` prop to taginput
- [#483](https://github.com/buefy/buefy/issues/483) Add `unselectable-days-of-week` prop to datepicker
- [#487](https://github.com/buefy/buefy/issues/487) Add `icon-size` prop to message
- [#492](https://github.com/buefy/buefy/issues/492) Add isAsc parameter to `custom-sort` function of table (thanks @frantic1048)
- [#494](https://github.com/buefy/buefy/issues/494) Add `unselectable-times` prop to timepicker
- [#525](https://github.com/buefy/buefy/issues/525) Add `pagination-size` prop to table (thanks @nateleavitt)
- [#531](https://github.com/buefy/buefy/issues/531) Add `confirm-key-codes` prop to taginput

### Fixes and changes

- Remove `max-results` prop from autocomplete, it now has a scrollbar with all results
- [#493](https://github.com/buefy/buefy/issues/493) Fix `keep-first` autocomplete prop with async data
- [#498](https://github.com/buefy/buefy/issues/498) Fix horizontal field on mobile
- [#500](https://github.com/buefy/buefy/issues/500) Fix message position for horizontal field (thanks @electrolinux)
- [#543](https://github.com/buefy/buefy/issues/543) Fix dropdown toggle programmatic

## 0.6.2

### New features

- **New component: Tag Input**, [see docs](https://buefy.org/documentation/taginput) (thanks @jgerbes)
- [#125](https://github.com/buefy/buefy/issues/125) Add `queue` prop to toast/snackbar and `defaultNoticeQueue` constructor option
    - Note that the animations aren't perfect right now
- [#432](https://github.com/buefy/buefy/issues/432) **Datepicker improved**: can add event indicators on it (thanks @chasegiunta)
- [#439](https://github.com/buefy/buefy/issues/439) Add support to horizontal field, with the `horizontal` prop (thanks @electrolinux)
- Add `mobile-native` prop to datepicker and timepicker
- Add `defaultDatepickerMobileNative` and `defaultTimepickerMobileNative` constructor options
- Add `events` prop to modal (to bind events programmatically)
- Add `position` prop to datepicker and timepicker
- Add `size` prop to dialog
- Add `tabstop` and `disabled` props to tag
- Add `.sync` option to table `current-page`

### Fixes and changes

- Maxlength counter for input only shows on focus
- Add padding to tab content
- Fix autocomplete with `keep-first` selecting on blur when nothing is shown
- Fix tabs buttons size sometimes flickering
- [#416](https://github.com/buefy/buefy/issues/416) Fix pagination color
- [#419](https://github.com/buefy/buefy/issues/419) Fix input icon size
- [#428](https://github.com/buefy/buefy/issues/428) Fix `current-page` from table to be reactive
- [#440](https://github.com/buefy/buefy/issues/440) Fix upload input file width (thanks @frantic1048)

## 0.6.1

- [#409](https://github.com/buefy/buefy/issues/409) Fix notification delete button
- [#410](https://github.com/buefy/buefy/issues/410) Fix alert triggering on upload

## 0.6.0

### Breaking changes

- Vue 2.5+ is now the minimum required version
- Bulma breaking changes, [see changelog](https://github.com/jgthms/bulma/blob/master/CHANGELOG.md#breaking-changes)
- **Removed** the deprecated prompt dialog `inputPlaceholder`, `inputName` and `inputMaxlength` props
- Buefy now uses [MDI icons from community](https://materialdesignicons.com/) instead, you'll have to change icon names and if you use a CDN you should change:

```html
<link
    rel="stylesheet"
    href="//cdn.materialdesignicons.com/2.0.46/css/materialdesignicons.min.css"
/>
```

### New features

- **New component: Timepicker**, [see docs](https://buefy.org/documentation/timepicker)
- **New component: Checkbox Button**, [see docs](https://buefy.org/documentation/checkbox)
- **New docs section: Extensions**, [see here](https://buefy.org/extensions/cleavejs)
- Support for Bulma 0.6.1
- Add `disabled` prop to tabItem
- Add `focusable` prop to table
- Add `focus()` method to table
- Add `hoverable` prop to table
- Add `custom-size` prop to icon
- Add `custom-class` prop to icon
- Add `detail-key` and `opened-detailed` props to table (thanks @wanxe)
- Add `scroll` prop to modal/dialog (changes what to do with `<body>` scrollbar)
- Add `parent` prop to modal, pass a Vue object to it to open component modal programmatically
- [#359](https://github.com/buefy/buefy/issues/359) Add `mobile-modal` prop to dropdown to enable/disable modal on mobile
- [#365](https://github.com/buefy/buefy/issues/365) Add `src/scss/utils/_all.scss` for easier modular importing (thanks @gwvt)
- [#377](https://github.com/buefy/buefy/issues/377) Add support to MDI icons from community
- [#387](https://github.com/buefy/buefy/issues/387) Add `current-page` prop to table (thanks @frantic1048)
- [#388](https://github.com/buefy/buefy/issues/388) Add `size` prop to radio and checkbox
- [#398](https://github.com/buefy/buefy/issues/398) Add `unselectable-dates` prop to datepicker to disable an array of dates
- [#399](https://github.com/buefy/buefy/issues/399) Add configurable closing options for dialog (like modal)

### Fixes

- Update tooltip font size and padding, it's a bit bigger now
- Update table keyboard navigation, now doesn't require pressing enter and only works when `focusable`
- [#288](https://github.com/buefy/buefy/issues/288) Fix input message from parent field (thanks @yarbshk)
- [#358](https://github.com/buefy/buefy/issues/358) Fix modal/dialog shifting content (`scroll` prop)
- [#380](https://github.com/buefy/buefy/issues/380) Fix clearing autocomplete input
- [#395](https://github.com/buefy/buefy/issues/395) Fix ref dropdown availability (thanks @frantic1048)

## 0.5.4

- **Deprecated** prompt dialog `inputPlaceholder`, `inputName` and `inputMaxlength` props, use new `inputAttrs` prop, [see docs](https://buefy.org/documentation/dialog)
- Fix `focus` method on select
- Table with `selected` prop can now be natigated with keyboard
- [#251](https://github.com/buefy/buefy/issues/251), [#345](https://github.com/buefy/buefy/issues/345) Add `bottom-left` slot to table
- [#334](https://github.com/buefy/buefy/issues/334) Add `defaultDialogConfirmText` and `defaultDialogCancelText` constructor options
- [#335](https://github.com/buefy/buefy/issues/335) Add `icon` and `iconPack` prop to dialog
- [#350](https://github.com/buefy/buefy/issues/350) Add Function type to `component` prop of modal (thanks @ivalkenburg)
- [#354](https://github.com/buefy/buefy/issues/354) Add tab key press to autocomplete (thanks @tmepple)
- [#356](https://github.com/buefy/buefy/issues/356) Fix table header alignment

## 0.5.3

- **New component: Collapse**, [see docs](https://buefy.org/documentation/collapse)
- **Panel deprecated**, use new Collapse component, [old docs here](https://buefy.org/documentation/panel)
- Update Bulma to v0.5.3
- [#223](https://github.com/buefy/buefy/issues/223) Add `footer` slot to table
- [#246](https://github.com/buefy/buefy/issues/246) Remove `key` on detailed rows of table component (thanks @Tirke)
- [#301](https://github.com/buefy/buefy/issues/301) Fix Bulma style override for radio and checkbox
- [#303](https://github.com/buefy/buefy/issues/303) Fix dropdown close on custom item when is replaced or changed
- [#305](https://github.com/buefy/buefy/issues/305) Fix datepicker calendar display when disabled and inline
- [#309](https://github.com/buefy/buefy/issues/309) Add `labelFor` prop to field component, to set native `for` attribute to the label tag (thanks @tmepple)
- [#314](https://github.com/buefy/buefy/issues/314) Set pack prop to next/prev icon buttons for datepicker
- [#315](https://github.com/buefy/buefy/issues/315) Fix escape regexp characters to autocomplete
- [#316](https://github.com/buefy/buefy/issues/316) Fix checkbox shrinking when text is very long (thanks @Tirke)
- [#317](https://github.com/buefy/buefy/issues/317) Add default datepicker constructor options
- [#324](https://github.com/buefy/buefy/issues/324) Fix table broken sort state
- [#330](https://github.com/buefy/buefy/issues/330) Fix table empty and detail disposition
- [#339](https://github.com/buefy/buefy/issues/339) Fix upload warning when is required
- [#340](https://github.com/buefy/buefy/issues/340) Add `size` prop to radio button

## 0.5.2

- [#262](https://github.com/buefy/buefy/issues/262) Add `empty` slot to autocomplete (empty message)
- [#264](https://github.com/buefy/buefy/issues/264) Add `has-counter` prop to input, add it when you want show or hide character counter when maxlength prop is passed
- [#265](https://github.com/buefy/buefy/issues/265) Fix disabled pagination (thanks @YassinOuider)
- [#272](https://github.com/buefy/buefy/issues/272) Add `readonly` prop to allow typing a date on datepicker
- [#273](https://github.com/buefy/buefy/issues/273) Fix autocomplete for SSR (thanks @LANSELOT)
- [#276](https://github.com/buefy/buefy/issues/276) Add `first-day-of-week` prop to datepicker
- [#279](https://github.com/buefy/buefy/issues/279) Fix table not default sorting async data
- [#289](https://github.com/buefy/buefy/issues/289) Fix dropdown-trigger container html tag
- [#291](https://github.com/buefy/buefy/issues/291) Add configurable closing options for Modal (thanks @jwahdatehagh)
- [#298](https://github.com/buefy/buefy/issues/298) Fix mobile detection datepicker for SSR
- [#302](https://github.com/buefy/buefy/issues/302) Fix datepicker calendar display when disabled

## 0.5.1

- **New component: Datepicker**, [see docs](https://buefy.org/documentation/datepicker) (thanks @bartboy011)
- **New component: Tag**, [see docs](https://buefy.org/documentation/tag)
- [#195](https://github.com/buefy/buefy/issues/195) Add `custom-key` prop to table column, add it when you want a column without label
- [#221](https://github.com/buefy/buefy/issues/221) Add backend pagination support to table (thanks @cappuc)
- [#214](https://github.com/buefy/buefy/issues/214) Add `active` prop to tooltip
- [#215](https://github.com/buefy/buefy/issues/215) Add `header` slot to table (custom headers)
- [#228](https://github.com/buefy/buefy/issues/228) Fix table checked rows not working on mobile
- [#235](https://github.com/buefy/buefy/issues/235) Add `custom-is-checked` prop to table column, add it when you want a custom compare function when is checkable
- [#237](https://github.com/buefy/buefy/issues/237) Fix emit blur event for input
- [#239](https://github.com/buefy/buefy/issues/239) Fix table columns on v-for loop
- [#241](https://github.com/buefy/buefy/issues/241) Fix remove tabItem when it's bounded to array
- [#242](https://github.com/buefy/buefy/issues/242) Update required Vue.js version (2.4+) (thanks @iwan-wijaya)
- [#243](https://github.com/buefy/buefy/issues/243) Add `default-sort-direction` prop to table, add it when you want change default sort direction on the first click
- [#260](https://github.com/buefy/buefy/issues/260) Fix radio/radio button emitting `input` multiple times (thanks @frantic1048)
- Add `meta` prop to table column, useful for custom headers
- Add `type` prop to switch (thanks @Tirke)
- Add `multiple` support to select
- Add `inline` prop to dropdown, items are shown inline and trigger removed
- Remove `has-custom-template` prop from autocomplete, just use scoped slot to have the same feature

## 0.5.0

### Breaking changes

- **Update Bulma to v0.5.1**, changes on Sass variables naming, [see docs](https://github.com/jgthms/bulma/blob/master/CHANGELOG.md#050)
    - Buefy Sass variables are also following the new convention
- **Removed Menu component**, it was experimental and wasn't good enough, needed too much to work and can easily be replaced with pure HTML
- Constructor option `defaultContentElement` renamed to `defaultContainerElement`
- `b-dropdown-option` renamed to `b-dropdown-item`
    - `subheader` prop renamed to `custom`
- Any attributes on Input, Select and Autocomplete will be added directly to `<input>` or `<select>` itself instead of the root element
- `change` events for all form controls (Input, Select Autocomplete, Checkbox, RadioGroup, Switch) that returned pure value will now return `$event` (and require `.native` modifier), use `input` instead
- Checkbox `custom-value` prop renamed to `native-value`
    - `checked` prop removed
- **Removed CheckboxGroup**, just add the same `v-model` to multiple Checkboxes and set a `native-value`, [see docs](https://buefy.org/documentation/checkbox)
- Radio and Radio Button `value` prop renamed to `native-value`
    - Add `v-model` support
    - Radio Buttons have to be wrapped on a field
- **Removed RadioGroup**, just add the same `v-model` to multiple Radios/RadioButtons and set a `native-value` [see docs](https://buefy.org/documentation/radio)
- Remove switch `checked` prop

### New stuff

- **New component: Upload**, [see docs](https://buefy.org/documentation/upload) (thanks @jtommy)
- Field `position` prop works for `grouped` fields
- Add `group-multiline` prop to field
- Add `size` prop to message
- [#191](https://github.com/buefy/buefy/issues/191) Add detail option (collapse) to table row, [see docs](https://buefy.org/documentation/table) (thanks @wanxe)
- [#201](https://github.com/buefy/buefy/issues/201) Add support to array on Field `message` prop (thanks @jtommy)
- [#207](https://github.com/buefy/buefy/issues/207) Add `centered` prop to table column
- Add `native-value`, `true-value` and `false-value` props to switch

### Bug fixes

- [#206](https://github.com/buefy/buefy/issues/206) Fix radio and checkbox within `v-for`

## 0.4.6

- **New component: Menu**, [see docs](https://buefy.org/documentation/menu) (thanks @tsctao)
- **New component: Panel**, [see docs](https://buefy.org/documentation/panel) (thanks @jtommy)
- **New component: Loading**, [see docs](https://buefy.org/documentation/loading) (thanks @jtommy)
- **Dropdown improved**: can add any content on it, can be triggered by hover, [see docs](https://buefy.org/documentation/dropdown)
- Remove `narrowed` prop from dropdown
- Update Bulma to v0.4.4
- Add CDN install method and JSFiddle examples
- Add boolean `addons` prop to field
- Fix message and notification inside `.media` element
- Fix pagination current page to not be clickable (thanks @jtommy)
- [#118](https://github.com/buefy/buefy/issues/118) Add Nuxt.js installation on docs
- [#171](https://github.com/buefy/buefy/issues/171) Fix modal not taking full width on mobile
- [#182](https://github.com/buefy/buefy/issues/182) Fix table not default sorting async data (thanks @jtommy)
- [#184](https://github.com/buefy/buefy/issues/184) Add `input` event on docs (input/autocomplete)
- [#190](https://github.com/buefy/buefy/issues/190) Add Vue.js required version on docs
- [#197](https://github.com/buefy/buefy/issues/197) Fix autocomplete `expanded` prop not working correctly

## 0.4.5

- Update Bulma to v0.4.3
- Page is now clipped when a modal/dialog is active (to avoid weird scroll behavior)
- Update modal docs example to not use the `component` prop, works better for events and is more common — Old way is not deprecated
- Remove programmatic component modal from docs since isn't a good practice and was causing too many issues
- Fix autocomplete `focus()` method
- [#106](https://github.com/buefy/buefy/issues/106) Fix prompt dialog vue-warning
- [#144](https://github.com/buefy/buefy/issues/144) Add `rows` prop to input (textarea)
- [#145](https://github.com/buefy/buefy/issues/145) Fix autocomplete not preventing form from submitting (thanks @jtommy)
- [#153](https://github.com/buefy/buefy/issues/153) Add return for `checkHtml5Validity()` method
- [#155](https://github.com/buefy/buefy/issues/155) Fix input/autocomplete `change` event (thanks @jtommy)
- [#157](https://github.com/buefy/buefy/issues/157) Fix table redundant level element generating extra padding
- [#159](https://github.com/buefy/buefy/issues/159) Fix modal with `.modal-card` responsiveness, added a `has-modal-card` prop
- [#165](https://github.com/buefy/buefy/issues/165) Fix safari button alignment on dialog (thanks @jtommy)
- [#154](https://github.com/buefy/buefy/issues/154) Add prop for when table data is empty (thanks @jtommy)
- [#170](https://github.com/buefy/buefy/issues/170) Fix dialogs min-width mobile

## 0.4.4

- [#139](https://github.com/buefy/buefy/issues/139) Fix notices durations and constructor options

## 0.4.3

- Update switch animation (it was laggy) and causing weird behavior within `<keep-alive>` components, [see updated animation](https://buefy.org/documentation/switch)
- Add tons of props to Autocomplete, [see here](https://buefy.org/documentation/autocomplete)
- **Dropdown button as addon now needs a `.control` element wrapping**
- Add some useful methods on docs for Input, Select, Autocomplete and Table
- Fix autocomplete list width
- [#38](https://github.com/buefy/buefy/issues/38) Add `animation` prop for dialog and modal, for custom animation (transition name)
- [#115](https://github.com/buefy/buefy/issues/115) Add `row-class` property to table to style row status, e.g.:

```html
<b-table :data="tableData" :row-class="row => row.amount < 10 && 'is-warning'"
    >[...]</b-table
>
```

- [#117](https://github.com/buefy/buefy/issues/117) Fix table row loop missing `key` prop
- [#122](https://github.com/buefy/buefy/issues/122) Fix async tab-items
- [#124](https://github.com/buefy/buefy/issues/124) Toast, Dialog, Snackbar and Programmatic Modal exposed
- [#128](https://github.com/buefy/buefy/issues/128) Add default notices duration constructor options (thanks @quimarche)
- [#130](https://github.com/buefy/buefy/issues/130) Fix checkbox/switch not emitting change event when using keyboard (thanks @gongzza)
- [#132](https://github.com/buefy/buefy/issues/132) Add dropdown `active-change` event to know when it's dropdown list is active/visible (thanks @bartboy011)
- [#134](https://github.com/buefy/buefy/issues/134) Add `true-value` and `false-value` props to checkbox

## 0.4.2

- Fix Buefy installation

## 0.4.1

- Fix table sorting null values
- Table null values always come last when sorting
- Add icon support to select
- Fix dropdown to not stay on top of trigger
- Fix switch disable state
- Add click events for dropdown option
- Fix dropdown disable state
- Fix table columns not being reactive
- [#90](https://github.com/buefy/buefy/issues/90) Fix tabs with long elements (thanks @mirshko)
- [#91](https://github.com/buefy/buefy/issues/91) Update Bulma to v0.4.2
- [#96](https://github.com/buefy/buefy/issues/96) Add `visible` prop to table column
- [#102](https://github.com/buefy/buefy/issues/102) Fix anchor tag / router-link on dropdown
- [#104](https://github.com/buefy/buefy/issues/104) Fix numeric zero values on input's maxlength (thanks @iwan-wijaya)

## 0.4.0

### I've broke some stuff...

- Remove `label`, `icon` and `icon-pack` properties from **DropdownOption** thanks to the new syntax, [see docs](https://buefy.org/documentation/dropdown)
- Remove `content` property from **TableColumn**, use `v-html` on an element inside TableColumn instead
- **Field**, **Snackbar** and **Toast** `position` property now needs the `is-` prefix (eg. `is-top-left` or `is-centered`) — _Gotta fix these inconsistencies while it's still in beta_
- Remove `on-off` prop from Switch

### Additions and fixes

- **New component: Autocomplete**, [see docs](https://buefy.org/documentation/autocomplete)
- **Switch design overhaul**, [see new style](https://buefy.org/documentation/switch)
- Fix Tabs dynamic height
- Add one more Sass variable: `$speed-slower: 250ms !default`
- Add `size` prop to Switch
- Add `.sync` modifier to Pagination `current` prop
- Add `active` property and changed animations of Notification and Message
- Add Dropdown within nav example
- All selections control (Checkbox, Radio, RadioButton and Switch) can now be focused and changed by keyboard
- [#69](https://github.com/buefy/buefy/issues/69) Add loading state to Table
- [#71](https://github.com/buefy/buefy/issues/71) Add background for checked rows on Table (thanks @mikejavier)
- [#72](https://github.com/buefy/buefy/issues/72) Fix Table overflow
- [#74](https://github.com/buefy/buefy/issues/74) Fix DropdownOption slots, can customize with HTML now
- [#76](https://github.com/buefy/buefy/issues/76) Modal close event accepts parameters (thanks @gongzza)
- [#77](https://github.com/buefy/buefy/issues/77) Add index to Table scoped slot (thanks @UrVerySpecial)
- [#78](https://github.com/buefy/buefy/issues/78) Fix Table sorting zero values (thanks @gwvt)
- [#82](https://github.com/buefy/buefy/issues/82) Fix Select with numeric zero value

## 0.3.2

- **New component: Tabs**, [see docs](https://buefy.org/documentation/tabs)
- Add `content` prop to TableColumn, use this instead of `v-html` or it might break on tables with `mobile-cards` (collapsed rows)
- Alert Dialog accepts string as well
- Dialog open with focus on confirm button (easier to just hit enter)
- Modal can be used in template as well (non programmatic)
- Table automatically scrolls if overflowed
- [#62](https://github.com/buefy/buefy/issues/62) Add sort direction with Table `mobile-cards`
- [#67](https://github.com/buefy/buefy/issues/67) Fix Table sort null values

## 0.3.1

- Field `grouped` now also works on nested Fields
- Add Modal props
- Fix all animations
- Fix row click error
- Fix `.sync` modifier
- [#56](https://github.com/buefy/buefy/issues/56) Fix selection controls initial state always false
- [#58](https://github.com/buefy/buefy/issues/58) Fix Table `checked-rows` prop not updating on Chrome

## 0.3.0

### Modal

Show any content you want in a modal programatically, like an image:

```javascript
this.$modal.open(
    `<p class="image is-4by3">
        <img src="./static/placeholder-1280x960.png">
    </p>`,
);
```

or a component:

```javascript
import CustomComponent from "./components/CustomComponent";

this.$modal.open({
    component: CustomComponent,
});
```

### Table

**Breakable changes on it**, now requires a scoped slot to wrap the columns, and a slot inside the column. You have now full control over the content of cells:

```html
<b-table :data="data">
    <template scope="props">
        <b-table-column field="id" label="ID" sortable numeric>
            {{ props.row.id }}
        </b-table-column>

        <b-table-column field="user.first_name" label="First Name" sortable>
            {{ props.row.user.first_name }}
        </b-table-column>

        <b-table-column
            field="date"
            label="Date"
            sortable
            v-html="formatDate(props.row.date)"
        >
        </b-table-column>

        <b-table-column field="gender" label="Gender">
            <b-icon
                pack="fa"
                :icon="props.row.gender === 'Male' ? 'mars' : 'venus'"
            >
            </b-icon>
            {{ props.row.gender }}
        </b-table-column>
    </template>
</b-table>
```

- Prop `selectable` renamed to `selected` and expects an Object, if you have Vuejs v2.3+ you can use the `.sync` modifier to make it two-way binding:

```html
<b-table :data="data" :selected.sync="selectedRow"></b-table>
```

is the same as:

```html
<b-table
    :data="data"
    :selected="selectedRow"
    @select="row => selectedRow = row"
></b-table>
```

- Table new prop `checked-rows` that expects an Array, if you have Vuejs v2.3+ you can use the `.sync` modifier to make it two-way binding
- Table `render-html` prop removed thanks to the new syntax
- Column `component` prop removed thanks to the new syntax
- Column `field` prop now accepts nested object keys

### Other

- **Breaking:** Select `b-option` is now only `option`
- **Breaking:** Dropdown `b-option` is now `b-dropdown-option`
- Fix Dropdown background overlay index
- [#43](https://github.com/buefy/buefy/issues/43) Fix Dialog cancel button focus state
- [#50](https://github.com/buefy/buefy/issues/50) Add `page-change` event on Table
- [#52](https://github.com/buefy/buefy/issues/52) Fix Select option
- [#53](https://github.com/buefy/buefy/issues/53) Add `type=button` to notifications

## 0.2.2

- Update Vue to 2.2.6
- Update Bulma to 0.4.1
- [#35](https://github.com/buefy/buefy/issues/35) Fix Dropdown TypeError
- [#29](https://github.com/buefy/buefy/issues/29), [#39](https://github.com/buefy/buefy/issues/39) Fix SSR
- [#42](https://github.com/buefy/buefy/issues/42) Fix Table `default-sort` prop
- [#40](https://github.com/buefy/buefy/issues/40) Select now use native select, removed `searchable` property

## 0.2.1

- Add `loading` property to Select
- Fix Checkbox disabled style
- Fix Input not being validated when v-model is updated
- Fix Input `loading` overlapping other icons
- Fix Input `password-reveal` icon being overlapped by Field `type` icon
- [#23](https://github.com/buefy/buefy/issues/23) Fix Select with addons overflowing
- [#30](https://github.com/buefy/buefy/issues/30) Fix Table `backend-sorting` resetting sorted column
- [#33](https://github.com/buefy/buefy/issues/33) Fix Input and Select on-blur listener removing user-defined Field `type` and `message`

## 0.2.0

- **New component: Select**
- **New component: Dropdown**
- **Breaking:** Rename Table property `html` to `render-html`
- Fix Pagination buttons messing up at pages 3 and 4
- Fix Dialog keeping keyup event
- Fix prompt Dialog not validating before confirming
- [#6](https://github.com/buefy/buefy/issues/6) Fix docs not working on IE. Thanks to [AngelMunoz](https://github.com/AngelMunoz)!
- [#9](https://github.com/buefy/buefy/issues/9) Fix Table `bordered` sorted column
- [#10](https://github.com/buefy/buefy/issues/10) Add Table `backend-sorting` property and `sort` event
- [#14](https://github.com/buefy/buefy/issues/14) Add `component` property on Table. Thanks to [korpa](https://github.com/korpa)!

## 0.1.5

- Fix [#12](https://github.com/buefy/buefy/issues/12)
- Refactored Notification and Message
- Add animation when closing Notification and Message

## 0.1.4

- Fix [#5](https://github.com/buefy/buefy/issues/5) — now serving compiled files
- Fix [#6](https://github.com/buefy/buefy/issues/6) (partially) — docs now working on Edge
- Add "UI Elements" on docs to specify that the user can use anything from Bulma
- Redone the construtor options structure to work with the compiled build

## 0.1.2

- Fix Switch two-way data binding not working correctly
- Fix Radio animation not working properly
- Fix [#2](https://github.com/buefy/buefy/issues/2) — select arrow misplaced
- Fix Input's help message overlapping maxlength's counter
- Fix Table column sorting — should start with ASC
- Fix Table mobile sorting not working

## 0.1.1

- Fix [#1](https://github.com/buefy/buefy/issues/1) — `lib` folder not published

## 0.1.0

- **New component: Input**
- **New component: Field**
- Documentation done

## 0.0.3

- **New component: Message**
- **New component: Tooltip**
- **New component: Dialog**
- Add size option to Pagination
- Notification slightly modified to keep original Bulma style
- Toasts and Snackbars now queue between each other
- Toast duration reduced to 2s

## 0.0.2

- **New component: Pagination**
- **Component rework: Notify is now Snackbar**
- Table now uses the Pagination component
- Toasts are now queued
- Option to load components individually
