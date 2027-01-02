import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import type { Component } from 'vue'
import Buefy from 'buefy'

const examples = import.meta.glob<{ default: Component }>([
    './{carousel,datepicker,dropdown,field,image,numberinput,otpinput,progress}/examples/*.vue',
    './{select,slider,switch,table,tabs}/examples/*.vue',
])

/** What a component makes itself. Its name has to come from there. */
const LIBRARY = [
    '.checkbox-cell',
    '.table-mobile-sort',
    '.multi-sort-cancel-icon',
    '.datepicker-header',
    '.carousel > .progress',
    // The search fields of the columns, without the one that an example puts there
    'thead th input:not([placeholder])',
].join()

const nameOf = (element: Element) =>
    element.getAttribute('aria-label') ||
    (element as HTMLInputElement).labels?.[0]?.textContent!.trim() ||
    element.getAttribute('placeholder') ||
    element.textContent!.trim()

enableAutoUnmount(afterEach)
afterEach(() => vi.unstubAllGlobals())

/** People copy the examples, and what they copy should work with a screen reader. */
describe('examples', () => {
    it.each(Object.keys(examples))('%s names its fields, buttons and images', async (path) => {
        vi.stubGlobal('fetch', () => new Promise(() => {}))
        const { default: example } = await examples[path]()
        mount(example, { attachTo: document.body, global: { plugins: [Buefy] } })
        await flushPromises()
        const nameless = [
            ...document.body.querySelectorAll('input:not([type="hidden"]), button'),
        ].filter((element) => !element.closest(LIBRARY) && !nameOf(element))
        // The text of its options is no name for a list
        const lists = [...document.body.querySelectorAll('select')].filter(
            (list) =>
                !list.closest(LIBRARY) && !list.getAttribute('aria-label') && !list.labels.length,
        )
        // Only the label counts: a number inside is the value
        const values = [
            ...document.body.querySelectorAll('[role="slider"], progress, [role="progressbar"]'),
        ].filter((element) => !element.closest(LIBRARY) && !element.getAttribute('aria-label'))
        const images = [...document.body.querySelectorAll('img:not([alt])')]
        expect(
            [...nameless, ...lists, ...values, ...images].map(({ outerHTML }) => outerHTML),
        ).toEqual([])
    })
})
