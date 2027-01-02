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
            'test-browser/table-sort-icon.spec.ts',
            'test-browser/tailwind.spec.ts',
        ],
        expect: 'skip',
        reason: 'They check the styles for Bulma: colors, borders, outlines, sizes and sides.',
    },
    {
        adapter: 'plain',
        tests: [
            'test-browser/direction.spec.ts > the direction of a component > slides a switch in a ltr page with a part in rtl',
            'test-browser/rtl-scripts.spec.ts > in a ltr page > Icons > points to the next item of a breadcrumb, unless an app decides',
            'test-browser/rtl-scripts.spec.ts > in a ltr page > Icons > points down when the details of a row are open, with chevron-right',
            'test-browser/rtl-scripts.spec.ts > in a ltr page > Icons > points down when the details of a row are open, with chevron-left',
            'test-browser/rtl-scripts.spec.ts > in a ltr page > Icons > points down when the details of a row are open, with play',
            'test-browser/rtl-scripts.spec.ts > in a rtl page > Icons > points to the next item of a breadcrumb, unless an app decides',
            'test-browser/rtl-scripts.spec.ts > in a rtl page > Icons > points down when the details of a row are open, with chevron-right',
            'test-browser/rtl-scripts.spec.ts > in a rtl page > Icons > points down when the details of a row are open, with chevron-left',
            'test-browser/rtl-scripts.spec.ts > in a rtl page > Icons > points down when the details of a row are open, with play',
        ],
        expect: 'fails',
        reason: 'Only the CSS for Bulma mirrors icons and moves arrows, and it finds them by class.',
    },
    {
        adapter: 'plain',
        tests: [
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
            'test-browser/carousel.spec.ts > shows the focus on a slide of a list',
            'test-browser/form-focus.spec.ts > Numberinput at its limit > keeps the ring of the focus at the maximum',
            'test-browser/form-focus.spec.ts > Numberinput at its limit > keeps the ring of the focus at the minimum',
            'test-browser/form-focus.spec.ts > Taginput at `maxtags` > has a name and the ring of the input',
            'test-browser/form-focus.spec.ts > Upload > shows the keyboard focus on a button',
            'test-browser/form-focus.spec.ts > Upload > shows the keyboard focus on a drop zone',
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
        tests: [
            'test-browser/otpinput.spec.ts > hides the look of autofill, not the focus',
            'test-browser/reduced-motion.spec.ts > with reduced motion > shows where the next character of a code goes',
        ],
        expect: 'fails',
        reason: 'The caret and the border of a box are drawn by the CSS for Bulma, or by an adapter.',
    },
    {
        adapter: 'plain',
        tests: [
            'test-browser/overlay-names.spec.ts > a dialog > 1200 pixels wide shows all of the title "Delete “The Progressive Web App Pitch of 2015”?"',
            'test-browser/overlay-names.spec.ts > a dialog > 390 pixels wide shows all of the title "Delete “The Progressive Web App Pitch of 2015”?"',
            'test-browser/overlay-names.spec.ts > a dialog > 390 pixels wide shows all of the title "the_progressive_web_app_pitch_of_2015_final_version_2.pdf"',
        ],
        expect: 'fails',
        reason: 'How the title of a dialog breaks into lines depends on its size and width.',
    },
    {
        adapter: 'plain',
        tests: [
            'test-browser/reduced-motion.spec.ts > with reduced motion > does not animate what has a duration of its own',
        ],
        expect: 'fails',
        reason: 'It starts with the stars of a rate, which only the CSS for Bulma moves.',
    },
    {
        adapter: 'plain',
        tests: [
            'test-browser/table-sticky-checkbox.spec.ts > a sticky column next to sticky checkboxes, dir="ltr" > follows a new width, and rows that come later',
            'test-browser/table-sticky-checkbox.spec.ts > a sticky column next to sticky checkboxes, dir="rtl" > follows a new width, and rows that come later',
        ],
        expect: 'fails',
        reason: 'Only the CSS for Bulma has the variable for the padding.',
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
