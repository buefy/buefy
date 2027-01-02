import type { AdapterName } from './adapters'

/** Tests that an adapter can't pass, and why. */
export interface Override {
    adapter: AdapterName
    /** As Vitest prints them: `src/a.spec.ts > group > test`, or only the start for all tests in it. */
    tests: string[]
    /**
     * - `fails`: they run, and have to fail. When one passes, the override is no longer needed. The
     *   first failed check hides all others, so use it only for a test that checks nothing else.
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
            `${ICONS} > buefyIcons > marks the box of an icon that comes by alias`,
            `${ICONS} > what BIcon adds to the answer of an adapter > spins the loading icon`,
            `${ICONS} > what an adapter gets and answers > has the size and color of BIcon`,
        ],
        expect: 'fails',
        reason: 'They look for the classes of Buefy around an icon.',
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
        tests: ['2by1', '3by1', 'b2y1'].map(
            (ratio) =>
                `src/components/image/Image.spec.ts > BImage > keeps the classes of ratio "${ratio}"`,
        ),
        expect: 'fails',
        reason: 'They compare the whole `class` with the one for Bulma.',
    },
    {
        adapter: 'plain',
        tests: [
            'src/components/modal/Modal.spec.ts > BModal > has the class that makes a modal visible',
        ],
        expect: 'fails',
        reason: 'It looks for `is-active`, which every modal of Bulma needs to be visible.',
    },
    {
        adapter: 'plain',
        tests: [
            'src/components/numberinput/Numberinput.spec.ts > BNumberinput > Rendered > has a gap around its buttons',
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
            'test-browser/direction.spec.ts > left-to-right text in dir="auto" > has the icon of a closed node of a tree as the styles have it',
            'test-browser/rtl-scripts.spec.ts > in a ltr page > Carousel > has the next arrow and the last indicator at the end',
            'test-browser/rtl-scripts.spec.ts > in a ltr page > CarouselList > has arrows that point outwards, and the previous one at the start',
            'test-browser/rtl-scripts.spec.ts > in a ltr page > Icons > points to the next item of a breadcrumb, unless an app decides',
            'test-browser/rtl-scripts.spec.ts > in a ltr page > Icons > points down when the details of a row are open, with chevron-right',
            'test-browser/rtl-scripts.spec.ts > in a ltr page > Icons > points down when the details of a row are open, with chevron-left',
            'test-browser/rtl-scripts.spec.ts > in a ltr page > Icons > points down when the details of a row are open, with play',
            'test-browser/rtl-scripts.spec.ts > in a rtl page > Carousel > has the next arrow and the last indicator at the end',
            'test-browser/rtl-scripts.spec.ts > in a rtl page > CarouselList > has arrows that point outwards, and the previous one at the start',
            'test-browser/rtl-scripts.spec.ts > in a rtl page > Icons > points to the next item of a breadcrumb, unless an app decides',
            'test-browser/rtl-scripts.spec.ts > in a rtl page > Icons > points outwards on the buttons of Pagination',
            'test-browser/rtl-scripts.spec.ts > in a rtl page > Icons > points outwards on the buttons of Steps',
            'test-browser/rtl-scripts.spec.ts > in a rtl page > Icons > points down when the details of a row are open, with chevron-right',
            'test-browser/rtl-scripts.spec.ts > in a rtl page > Icons > points down when the details of a row are open, with chevron-left',
            'test-browser/rtl-scripts.spec.ts > in a rtl page > Icons > points down when the details of a row are open, with play',
            'test-browser/rtl-scripts.spec.ts > in a rtl page > Tree > points to the children of a closed node',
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
            'test-browser/form-focus.spec.ts > Numberinput at its limit > keeps the ring of the focus at the maximum',
            'test-browser/form-focus.spec.ts > Numberinput at its limit > keeps the ring of the focus at the minimum',
            'test-browser/input-icons.spec.ts > shows the focus on the button that reveals a password',
            'test-browser/inputs.spec.ts > keeps the native color picker visible in a grouped field',
            'test-browser/inputs.spec.ts > leaves room for the color next to an icon: ',
            'test-browser/inputs.spec.ts > leaves room for the color next to an icon: is-large',
            'test-browser/inputs.spec.ts > shows only the spinner on a loading color picker',
            'test-browser/reduced-motion.spec.ts > with reduced motion > does not keep a skeleton moving',
            'test-browser/reduced-motion.spec.ts > with reduced motion > keeps what shows that something is still working',
        ],
        expect: 'fails',
        reason: 'They check what Bulma shows: the ring of the focus, a spinner, the width of a field.',
    },
    {
        adapter: 'plain',
        tests: ['ltr', 'rtl'].flatMap((dir) =>
            [320, 1024, 1366].map(
                (width) =>
                    `test-browser/table-scrollable.spec.ts > a scrollable table, ${dir} > at ${width}px > keeps the overlay over all of a loading table`,
            ),
        ),
        expect: 'fails',
        reason: 'The CSS of a table makes the overlay as large as the table, and finds it by its class.',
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
            'test-browser/clockpicker.spec.ts > has readable switches in the light theme',
            'test-browser/clockpicker.spec.ts > has readable switches in the dark theme',
        ],
        expect: 'skip',
        reason: 'They check the contrast of the colors of Bulma.',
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
