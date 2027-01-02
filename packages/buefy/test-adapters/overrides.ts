import type { AdapterName } from './adapters'

/** Tests that an adapter can't pass, and why. */
export interface Override {
    adapter: AdapterName
    /** As Vitest prints them: `src/a.spec.ts > group > test`, or only the start for all tests in it. */
    tests: string[]
    /**
     * - `fails`: they run, and have to fail. When one passes, the override is no longer needed.
     * - `skip`: they don't run. Only for what has no meaning with the adapter, such as the look of
     *   Bulma.
     */
    expect: 'fails' | 'skip'
    reason: string
}

const ICONS = 'src/components/icon/IconAdapters.spec.ts > icon adapters'

export const overrides: Override[] = [
    {
        adapter: 'plain',
        tests: [
            `${ICONS} > without the icons option > renders the HTML of the icon packs, the component and the aliases`,
            `${ICONS} > without the icons option > leaves the root of a component as the component made it`,
            `${ICONS} > buefyIcons > draws the icons of Buefy, and leaves the icons of the app to the pack`,
            `${ICONS} > buefyIcons > falls back to the icon pack for a meaning without an adapter`,
            `${ICONS} > buefyIcons > draws the icons that come by alias the same as without it`,
            `${ICONS} > what BIcon adds to the answer of an adapter > spins the loading icon`,
            `${ICONS} > what BIcon adds to the answer of an adapter > adds none of it without an adapter`,
            `${ICONS} > what an adapter gets and answers > renders paths, with size, color and class from BIcon`,
            `${ICONS} > what an adapter gets and answers > renders components, with their props`,
            `${ICONS} > what an adapter gets and answers > renders a symbol of a sprite`,
            `${ICONS} > what an adapter gets and answers > renders the classes and the text of a font`,
            `${ICONS} > an adapter with a mistake > counts as no answer if it answers with a component that its map does not have`,
            `${ICONS} > an adapter with a mistake > counts as no answer if it answers with a path that its map does not have`,
            `${ICONS} > an adapter with a mistake > counts as no answer if it answers with an empty address of a symbol`,
            `${ICONS} > an adapter with a mistake > counts as no answer if it answers with an empty object`,
            `${ICONS} > an adapter with a mistake > counts as no answer if it answers with a string`,
            `${ICONS} > an adapter with a mistake > counts as no answer if it answers with true`,
            `${ICONS} > several adapters > asks them in order, and then the icon pack`,
        ],
        expect: 'fails',
        reason: 'They compare the whole HTML of an icon, which has the classes of Bulma.',
    },
    {
        adapter: 'plain',
        tests: [
            'src/components/checkbox/CheckboxButton.spec.ts > BCheckboxButton > is colored only if the input is checked: no value',
            'src/components/checkbox/CheckboxButton.spec.ts > BCheckboxButton > is colored only if the input is checked: another object in an array',
            'src/components/radio/RadioButton.spec.ts > BRadioButton > is colored only if the input is checked: another object',
        ],
        expect: 'fails',
        reason: 'An adapter always gets the type, and decides itself when a button has its color.',
    },
    {
        adapter: 'plain',
        tests: [
            'src/components/modal/Modal.spec.ts > BModal > should be rendered on mounted if active is false but renderOnMounted is true',
        ],
        expect: 'fails',
        reason: 'It looks for `is-active`, which every modal of Bulma needs to be visible.',
    },
    {
        adapter: 'plain',
        tests: [
            'src/components/numberinput/Numberinput.spec.ts > BNumberinput > Rendered > renders by default',
        ],
        expect: 'fails',
        reason: 'It looks for `is-grouped`, which only says that the buttons are not compact.',
    },
    {
        adapter: 'plain',
        tests: [
            'test-browser/addons.spec.ts',
            'test-browser/buefy-only.spec.ts',
            'test-browser/contrast.spec.ts',
            'test-browser/field-multiline.spec.ts',
            'test-browser/focus-style.spec.ts',
            'test-browser/forced-colors.spec.ts',
            'test-browser/icon-adapters.spec.ts',
            'test-browser/input-border.spec.ts',
            'test-browser/label-on-border.spec.ts',
            'test-browser/narrow-datepicker.spec.ts',
            'test-browser/rtl.spec.ts',
            'test-browser/styles.spec.ts',
            'test-browser/tailwind.spec.ts',
        ],
        expect: 'skip',
        reason: 'They check the styles for Bulma: colors, borders, outlines, sizes and sides.',
    },
    {
        adapter: 'plain',
        tests: [
            'test-browser/direction.spec.ts > the direction of a component > slides a switch in a ltr page with a part in rtl',
            'test-browser/direction.spec.ts > left-to-right text in dir="auto" > opens a node of a tree with the key towards its children',
            'test-browser/rtl-scripts.spec.ts > in a ltr page > Carousel > has the next arrow and the last indicator at the end',
            'test-browser/rtl-scripts.spec.ts > in a ltr page > CarouselList > shows the chosen item at the start',
            'test-browser/rtl-scripts.spec.ts > in a ltr page > Icons > points down when the details of a row are open, with chevron-right',
            'test-browser/rtl-scripts.spec.ts > in a ltr page > Icons > points down when the details of a row are open, with chevron-left',
            'test-browser/rtl-scripts.spec.ts > in a ltr page > Icons > points down when the details of a row are open, with play',
            'test-browser/rtl-scripts.spec.ts > in a rtl page > Carousel > has the next arrow and the last indicator at the end',
            'test-browser/rtl-scripts.spec.ts > in a rtl page > CarouselList > shows the chosen item at the start',
            'test-browser/rtl-scripts.spec.ts > in a rtl page > Icons > points outwards on the buttons of Pagination',
            'test-browser/rtl-scripts.spec.ts > in a rtl page > Icons > points outwards on the buttons of Datepicker',
            'test-browser/rtl-scripts.spec.ts > in a rtl page > Icons > points outwards on the buttons of Steps',
            'test-browser/rtl-scripts.spec.ts > in a rtl page > Icons > points down when the details of a row are open, with chevron-right',
            'test-browser/rtl-scripts.spec.ts > in a rtl page > Icons > points down when the details of a row are open, with chevron-left',
            'test-browser/rtl-scripts.spec.ts > in a rtl page > Icons > points down when the details of a row are open, with play',
            'test-browser/rtl-scripts.spec.ts > in a rtl page > Tree > opens and closes a node with the arrow key that points there',
        ],
        expect: 'fails',
        reason: 'Only the CSS for Bulma mirrors icons and moves arrows, and it finds them by class.',
    },
    {
        adapter: 'plain',
        tests: [
            'test-browser/tree.spec.ts > keeps the name close to its checkbox, with the size "" in a ltr page',
            'test-browser/tree.spec.ts > keeps the name close to its checkbox, with the size "" in a rtl page',
            'test-browser/tree.spec.ts > keeps the name close to its checkbox, with the size "is-small" in a ltr page',
            'test-browser/tree.spec.ts > keeps the name close to its checkbox, with the size "is-small" in a rtl page',
            'test-browser/tree.spec.ts > keeps the name close to its checkbox, with the size "is-medium" in a ltr page',
            'test-browser/tree.spec.ts > keeps the name close to its checkbox, with the size "is-medium" in a rtl page',
            'test-browser/tree.spec.ts > keeps the name close to its checkbox, with the size "is-large" in a ltr page',
            'test-browser/tree.spec.ts > keeps the name close to its checkbox, with the size "is-large" in a rtl page',
            'test-browser/tree.spec.ts > keeps the name close to its checkbox, with the size "is-size-3" in a ltr page',
            'test-browser/tree.spec.ts > keeps the name close to its checkbox, with the size "is-size-3" in a rtl page',
            'test-browser/tree.spec.ts > scales all parts of a node with the size, in a ltr page',
            'test-browser/tree.spec.ts > scales all parts of a node with the size, in a rtl page',
            'test-browser/tree.spec.ts > lets an app set the size of the icons',
        ],
        expect: 'fails',
        reason: 'The CSS for Bulma scales the checkboxes and icons of a tree.',
    },
    {
        adapter: 'plain',
        tests: [
            'test-browser/icon-spin.spec.ts > spins the loading icon of a Tree once with an adapter',
        ],
        expect: 'fails',
        reason: 'Both the tree and the adapter turn the icon. The classes of a tree are not parts yet.',
    },
    {
        adapter: 'plain',
        tests: [
            'test-browser/form-focus.spec.ts > Numberinput at its limit > keeps the focus on the button at the maximum',
            'test-browser/form-focus.spec.ts > Numberinput at its limit > keeps the focus on the button at the minimum',
            'test-browser/input-icons.spec.ts > reveals a password with the keyboard, and stays at the button',
            'test-browser/inputs.spec.ts > keeps the native color picker visible in a grouped field',
            'test-browser/inputs.spec.ts > leaves room for the color next to an icon: ',
            'test-browser/inputs.spec.ts > leaves room for the color next to an icon: is-large',
            'test-browser/inputs.spec.ts > shows only the spinner on a loading color picker',
            'test-browser/reduced-motion.spec.ts > with reduced motion > keeps what shows that something is still working',
        ],
        expect: 'fails',
        reason: 'They check what Bulma shows: the ring of the focus, a spinner, the width of a field.',
    },
    {
        adapter: 'plain',
        tests: [
            'test-browser/modal-container.spec.ts > a modal in a container > keeps the footer of a card in view',
            'test-browser/modal-container.spec.ts > a modal in a container > keeps the footer of a card in a form in view',
            'test-browser/modal-container.spec.ts > a modal in a container > keeps the footer of a card that fills the container in view',
            'test-browser/modal-container.spec.ts > a modal in a container > fills the container with a card and `full-screen`',
        ],
        expect: 'fails',
        reason: 'The card belongs to the app, and only the CSS for Bulma fits it into a small container.',
    },
    {
        adapter: 'plain',
        tests: [
            'test-browser/overlays.spec.ts > removes all old classes from an autocomplete in the body',
        ],
        expect: 'fails',
        reason: 'It compares the whole `class` with the one for Bulma.',
    },
]
