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
]
