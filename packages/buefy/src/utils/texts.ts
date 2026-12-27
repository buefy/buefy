import type { BuefyConfig } from './config'

/**
 * Every text that Buefy itself adds to a page, in one language: labels, and names that only screen
 * readers announce. An app sets them with the `texts` option.
 *
 * @remarks
 * Use it as the type of a language file, so that TypeScript finds missing and misspelled keys. A
 * minor version can add keys. A missing text is English, but an empty one stays empty. The names of
 * days and months, and AM and PM, aren't here: they follow `defaultLocale`.
 *
 * A name in braces stands for a value, such as `{total}`. Numbers are filled in as they are, so
 * `defaultLocale` doesn't format them. These are strings and not functions, so
 * that a server can send a language as JSON.
 *
 * For Buefy itself: a key exists only for a text with an English default, because a translator
 * can't tell what to write for an empty one.
 *
 * @public
 */
export interface BuefyTexts {
    carousel: {
        /** Shown while the pointer keeps the slides from moving. */
        pause: string
    }
    clockpicker: {
        /** Switches to the hours. */
        hours: string
        /** Switches to the minutes. There is only space for a short text. */
        minutes: string
    }
    colorpicker: {
        /** Name of the field for the red part. */
        red: string
        /** Name of the field for the green part. */
        green: string
        /** Name of the field for the blue part. */
        blue: string
        /** The letter next to the field for the red part. */
        redShort: string
        /** The letter next to the field for the green part. */
        greenShort: string
        /** The letter next to the field for the blue part. */
        blueShort: string
        /** Name of the slider for the hue. */
        hue: string
        /** Name of the slider that changes the saturation and the lightness. */
        saturationAndLightness: string
        /** Name of the slider for the transparency. */
        transparency: string
    }
    dialog: {
        /** The button that confirms. */
        confirm: string
        /** The button that cancels. */
        cancel: string
    }
    modal: {
        /** Name of the close button. */
        close: string
    }
    navbar: {
        /** Name of the navigation. */
        label: string
        /** Name of the button that opens the menu on small screens. */
        menu: string
    }
    pagination: {
        /** The items on this page, if `simple`: `{first}`, `{last}` and `{total}`. */
        items: string
        /** The same with one item on each page: `{first}` and `{total}`. */
        item: string
    }
    sidebar: {
        /** Name of the close button. */
        close: string
    }
    snackbar: {
        /** The button that does the action. */
        action: string
    }
    themeSwitcher: {
        /** Name of the switcher. */
        label: string
        /** The light theme. */
        light: string
        /** The dark theme. */
        dark: string
        /** The theme of the operating system. */
        system: string
        /** Name of the button that opens the menu: `{label}`, and the chosen `{theme}`. */
        button: string
    }
    tree: {
        /** Shown instead of the nodes if there are none. */
        empty: string
    }
}

/**
 * What the `texts` option takes: a complete language, or only the texts to change.
 *
 * @public
 */
export type BuefyTextOptions = {
    [Group in keyof BuefyTexts]?: Partial<BuefyTexts[Group]>
}

// One constant for each group, so that the bundle of a component only gets its own texts

export const carouselTexts: BuefyTexts['carousel'] = { pause: 'Pause' }

export const clockpickerTexts: BuefyTexts['clockpicker'] = { hours: 'Hours', minutes: 'Min' }

export const colorpickerTexts: BuefyTexts['colorpicker'] = {
    red: 'Red',
    green: 'Green',
    blue: 'Blue',
    redShort: 'R',
    greenShort: 'G',
    blueShort: 'B',
    hue: 'Hue',
    saturationAndLightness: 'Saturation and lightness',
    transparency: 'Transparency',
}

export const dialogTexts: BuefyTexts['dialog'] = { confirm: 'OK', cancel: 'Cancel' }

export const modalTexts: BuefyTexts['modal'] = { close: 'close' }

export const navbarTexts: BuefyTexts['navbar'] = { label: 'main navigation', menu: 'menu' }

export const paginationTexts: BuefyTexts['pagination'] = {
    items: '{first}-{last} / {total}',
    item: '{first} / {total}',
}

export const sidebarTexts: BuefyTexts['sidebar'] = { close: 'Close' }

export const snackbarTexts: BuefyTexts['snackbar'] = { action: 'OK' }

/** The first four are also the defaults of the older options in `config.ts`. */
export const themeSwitcherTexts: BuefyTexts['themeSwitcher'] = {
    label: 'Color theme',
    light: 'Light theme',
    dark: 'Dark theme',
    system: 'Match system theme',
    button: '{label}: {theme}',
}

export const treeTexts: BuefyTexts['tree'] = { empty: 'No data' }

/**
 * The English texts of Buefy: a start for another language, and what `texts` can be set to for
 * going back to English.
 *
 * @remarks
 * Copy it, and don't change it: it shares its groups with the components. They don't import this
 * object, because the bundle of each would then contain the texts of all others.
 *
 * @public
 */
export const englishTexts: BuefyTexts = {
    carousel: carouselTexts,
    clockpicker: clockpickerTexts,
    colorpicker: colorpickerTexts,
    dialog: dialogTexts,
    modal: modalTexts,
    navbar: navbarTexts,
    pagination: paginationTexts,
    sidebar: sidebarTexts,
    snackbar: snackbarTexts,
    themeSwitcher: themeSwitcherTexts,
    tree: treeTexts,
}

/**
 * The texts of one component in the language of its app, with English for each one that is missing.
 *
 * @remarks
 * An older option for one text, such as `defaultDialogConfirmText`, wins: check it first. In a
 * component, call this in the `default` of a prop or in a computed property. Name that `buefyTexts`,
 * because an app that extends the component can have its own `texts`. Both keep their value
 * when the options change, so a component never shows two languages at once.
 *
 * @param english - the constant of the same group
 */
export const textsOf = <Group extends keyof BuefyTexts>(
    config: Pick<BuefyConfig, 'texts'>,
    group: Group,
    english: BuefyTexts[Group],
): BuefyTexts[Group] => {
    const own = config.texts?.[group]
    const texts = { ...english }
    for (const key in english) texts[key] = own?.[key] ?? english[key]
    return texts
}

/** Puts values in a text: `fillText('Page {page}', { page: 3 })`. Leaves unknown names as they are. */
export const fillText = (text: string, values: Record<string, string | number>) =>
    text.replace(/\{(\w+)\}/g, (match, name) =>
        // every object has a `constructor`
        Object.prototype.hasOwnProperty.call(values, name) ? String(values[name]) : match,
    )
