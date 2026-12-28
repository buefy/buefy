import { createApp } from 'vue'
import { onTestFinished } from 'vitest'

import { createTestApp } from './app'

// For tests that choose the stylesheets themselves. Their page must not load the one with all of
// Bulma, as `mount.ts` does.

/** Puts stylesheets on the page, in this order, until the test ends or the result is called. */
export const load = (...sheets: string[]) => {
    const elements = sheets.map((css) => {
        const element = document.createElement('style')
        element.textContent = css
        document.head.append(element)
        return element
    })
    const unload = () => elements.forEach((element) => element.remove())
    onTestFinished(unload)
    return unload
}

export const show = (template: string) => {
    const host = document.createElement('div')
    document.body.append(host)
    const app = createTestApp(template, createApp)
    app.mount(host)
    onTestFinished(() => {
        app.unmount()
        host.remove()
    })
}

/** What the browser makes of the styles, for every element on the page. */
export const look = () =>
    Array.from(document.body.querySelectorAll('*')).flatMap((element) =>
        ['', '::before', '::after'].flatMap((pseudo) => {
            const style = getComputedStyle(element, pseudo)
            // it is not on the page, and most elements have none
            if (pseudo && style.content === 'none') return []
            // Firefox lists variables as well, but leaves out some of them, and not always the same
            const names = Array.from(style).filter((name) => !name.startsWith('--'))
            const values = names.map((name) => `${name}: ${style.getPropertyValue(name)}`)
            // one text, because comparing long lists is slow
            return `${element.tagName}.${element.getAttribute('class')}${pseudo}\n${values.join('\n')}`
        }),
    )
