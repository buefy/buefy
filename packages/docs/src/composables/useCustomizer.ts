import { reactive } from 'vue'

import { readStorage, removeStorage, writeStorage } from '@/utils/storage'

export const COLOR_LABELS = {
    primary: 'Primary',
    link: 'Link',
    info: 'Info',
    success: 'Success',
    warning: 'Warning',
    danger: 'Danger',
}
export type ColorKey = keyof typeof COLOR_LABELS
export const COLOR_KEYS = Object.keys(COLOR_LABELS) as ColorKey[]

/** Lengths and times, with the variable that each one sets. */
export const NUMBERS = {
    radius: { variable: '--bulma-radius', unit: 'px', min: 0, max: 20 },
    sizeNormal: { variable: '--bulma-size-normal', unit: 'rem', min: 0.75, max: 1.25 },
    speedSlow: { variable: '--bulma-speed-slow', unit: 'ms', min: 0, max: 500 },
    speedSlower: { variable: '--bulma-speed-slower', unit: 'ms', min: 0, max: 500 },
} as const
export type NumberKey = keyof typeof NUMBERS
const NUMBER_KEYS = Object.keys(NUMBERS) as NumberKey[]

type Values = Record<ColorKey, string> & Record<NumberKey, number>
/** The variables that were set for each component, such as `{ table: { '--bulma-…': '0' } }`. */
type ComponentVariables = Record<string, Record<string, string>>

const DEFAULTS: Values = {
    primary: '#7957d5',
    link: '#363636',
    info: '#3e8ed0',
    success: '#48c78e',
    warning: '#ffe08a',
    danger: '#f14668',
    radius: 4,
    sizeNormal: 1,
    speedSlow: 150,
    speedSlower: 250,
}

// The docs of every version share this key and the format of its value. Docs frozen at an old
// release can't be changed, so neither can the format.
const STORAGE_KEY = 'buefy-customizer'
const STYLE_ID = 'buefy-customizer-styles'

/** Where each component sets its variables, if it isn't `.b-` and its name. */
const COMPONENT_SELECTORS: Record<string, string> = {
    autocomplete: '.autocomplete',
    breadcrumb: '.breadcrumb',
    carousel: '.carousel',
    colorpicker: '.colorpicker',
    datepicker: '.datepicker',
    dialog: '.dialog',
    dropdown: '.dropdown',
    field: '.field',
    icon: '.icon',
    image: '.b-image-wrapper',
    loading: '.loading-overlay',
    menu: '.menu',
    message: '.message',
    modal: '.modal',
    navbar: '.navbar',
    notification: '.notification',
    pagination: '.pagination',
    progress: '.progress-wrapper',
    rate: '.rate',
    select: '.select',
    snackbar: '.notices',
    switch: '.switch',
    tag: '.tag',
    taginput: '.taginput',
    timepicker: '.timepicker',
    toast: '.notices',
    upload: '.upload',
}

const selectorOf = (component: string) =>
    Object.hasOwn(COMPONENT_SELECTORS, component)
        ? COMPONENT_SELECTORS[component]
        : `.b-${component}`

const values = reactive<Values>({ ...DEFAULTS })
const componentVariables = reactive<ComponentVariables>({})

function hexToHsl(hex: string): { h: number; s: number; l: number } {
    const [r, g, b] = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255)
    const max = Math.max(r, g, b)
    const min = Math.min(r, g, b)
    const lightness = (max + min) / 2
    const range = max - min
    let hue = 0
    let saturation = 0
    if (range) {
        saturation = range / (lightness > 0.5 ? 2 - max - min : max + min)
        if (max === r) hue = (g - b) / range + (g < b ? 6 : 0)
        else if (max === g) hue = (b - r) / range + 2
        else hue = (r - g) / range + 4
    }
    return {
        h: Math.round(hue * 60),
        s: Math.round(saturation * 100),
        l: Math.round(lightness * 100),
    }
}

/**
 * The variables for `:root`. One with its default has no value, so that the light and dark themes
 * keep their own.
 */
function getRootVariables(): [name: string, value: string | null][] {
    return [
        ...COLOR_KEYS.flatMap((key): [string, string | null][] => {
            const { h, s, l } = hexToHsl(values[key])
            const isChanged = values[key] !== DEFAULTS[key]
            return [
                [`--bulma-${key}-h`, isChanged ? `${h}deg` : null],
                [`--bulma-${key}-s`, isChanged ? `${s}%` : null],
                [`--bulma-${key}-l`, isChanged ? `${l}%` : null],
            ]
        }),
        ...NUMBER_KEYS.map((key): [string, string | null] => {
            const { variable, unit } = NUMBERS[key]
            return [variable, values[key] !== DEFAULTS[key] ? `${values[key]}${unit}` : null]
        }),
    ]
}

/** Whether a value ends where its declaration ends. Anything else could change other rules. */
export function isUsableValue(value: unknown): value is string {
    if (typeof value !== 'string' || /[{};\\]|\/\*/.test(value)) return false
    let rest = value.replace(/"[^"\n]*"|'[^'\n]*'/g, '')
    let length
    do {
        length = rest.length
        rest = rest.replace(/\([^()[\]]*\)|\[[^()[\]]*\]/g, '')
    } while (rest.length < length)
    return !/["'()[\]]/.test(rest)
}

function getComponentCss(): string {
    const bySelector: Record<string, string[]> = {}
    for (const [component, variables] of Object.entries(componentVariables)) {
        const lines = (bySelector[selectorOf(component)] ??= [])
        lines.push(...Object.entries(variables).map(([name, value]) => `  ${name}: ${value};`))
    }
    return Object.entries(bySelector)
        .map(([selector, lines]) => `${selector} {\n${lines.join('\n')}\n}`)
        .join('\n\n')
}

function apply() {
    const { style } = document.documentElement
    for (const [name, value] of getRootVariables()) {
        // `null` removes it
        style.setProperty(name, value)
    }

    let element = document.getElementById(STYLE_ID)
    const css = getComponentCss()
    if (!css) return element?.remove()
    if (!element) {
        element = document.createElement('style')
        element.id = STYLE_ID
        // At the end, because Buefy's own rules are as specific as these
        document.head.append(element)
    }
    element.textContent = css
}

function save() {
    writeStorage(STORAGE_KEY, JSON.stringify({ values, componentVarOverrides: componentVariables }))
}

/**
 * Shows the colors and sizes that the visitor chose before. Call it once, before the first page
 * renders. What is stored may be broken, or from docs of another version: only what can be used
 * is taken.
 */
export function applyStoredLook() {
    let stored
    try {
        stored = JSON.parse(readStorage(STORAGE_KEY) ?? 'null')
    } catch {
        return
    }
    if (!stored || typeof stored !== 'object') return

    // The oldest format has only the values
    const storedValues = stored.values ?? stored
    for (const key of COLOR_KEYS) {
        const color = storedValues[key]
        if (typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color)) values[key] = color
    }
    for (const key of NUMBER_KEYS) {
        const { min, max } = NUMBERS[key]
        const number = storedValues[key]
        if (Number.isFinite(number)) values[key] = Math.min(Math.max(number, min), max)
    }
    for (const [component, variables] of Object.entries(stored.componentVarOverrides ?? {})) {
        // The name becomes part of a selector
        if (!/^[a-z]+$/.test(component) || !variables || typeof variables !== 'object') continue
        const usable = Object.entries(variables).filter(
            ([name, value]) => /^--[\w-]+$/.test(name) && isUsableValue(value),
        )
        if (usable.length) componentVariables[component] = Object.fromEntries(usable)
    }
    apply()
}

/** The look that the visitor puts together. Each change shows at once, and is stored. */
export function useCustomizer() {
    return {
        values,
        componentVariables,
        setValue<Key extends keyof Values>(key: Key, value: Values[Key]) {
            ;(values as Values)[key] = value
            apply()
            save()
        },
        /**
         * An empty value goes back to the default. Returns whether the value could be used, and
         * changes nothing otherwise.
         */
        setComponentVariable(component: string, name: string, value: string): boolean {
            if (!isUsableValue(value)) return false
            const variables = { ...componentVariables[component] }
            if (value.trim()) variables[name] = value.trim()
            else delete variables[name]
            if (Object.keys(variables).length) componentVariables[component] = variables
            else delete componentVariables[component]
            apply()
            save()
            return true
        },
        reset() {
            Object.assign(values, DEFAULTS)
            for (const component of Object.keys(componentVariables)) {
                delete componentVariables[component]
            }
            apply()
            removeStorage(STORAGE_KEY)
        },
        /** The changes as CSS to paste into an app. */
        toCss(): string {
            const lines = getRootVariables()
                .filter(([, value]) => value)
                .map(([name, value]) => `  ${name}: ${value};`)
            const root = lines.length ? `:root {\n${lines.join('\n')}\n}` : ''
            return (
                [root, getComponentCss()].filter(Boolean).join('\n\n') ||
                '/* No customizations applied */'
            )
        },
    }
}
