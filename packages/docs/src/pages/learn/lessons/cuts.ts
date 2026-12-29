/**
 * Makes the results that the landing page of Learn shows: the HTML of a few elements from the
 * solution of a lesson, in the state that `cut` in `learn.json` asks for. They cost the page no
 * script, and Buefy's stylesheet gives them the look of the theme.
 */
import { vi } from 'vitest'
import { DOMWrapper } from '@vue/test-utils'

import type { CutAction, LearnTrack } from '@/data/learn'

import { mountApp, solutionOf } from './testTrack'

/** For dates that a solution takes from the clock. */
const NOW = new Date(2027, 0, 4, 12)
/** The files of the public API in the docs, which are what the solutions load. */
const API = import.meta.glob<string>('/public/api/v1/*.json', {
    query: '?raw',
    import: 'default',
    eager: true,
})

/** Elements of a picture. Text in others, such as `xmp`, could come back as elements. */
const ELEMENTS = [
    ...['a', 'b', 'br', 'button', 'code', 'div', 'em', 'footer', 'h1', 'h2', 'h3', 'h4', 'header'],
    ...['hr', 'i', 'input', 'label', 'li', 'nav', 'ol', 'option', 'p', 'progress', 'section'],
    ...['select', 'small', 'span', 'strong', 'table', 'tbody', 'td', 'textarea', 'tfoot', 'th'],
    ...['thead', 'tr', 'ul'],
]
/** All that a picture needs. */
const KEPT = [
    ...['class', 'style', 'type', 'value', 'checked', 'selected', 'disabled', 'colspan', 'max'],
    // A table shows it on a phone
    'data-label',
    'data-theme',
]
/** What a picture does without: labels, ids and links are for people who use the real thing. */
const DROPPED =
    /^(aria-[a-z]+|data-v-\w+|(true|false)-value|autocomplete|draggable|for|href|id|inert|required|role|tabindex)$/
const OUTSIDE = /^\s*(?:[a-z][\w+.-]*:|\/\/)/i
/** What can load a file in a `style`. A backslash can hide it. */
const LOADS = /\b(?:url|src|image|image-set)\(|@|\\/i

/** Removes what a picture doesn't need, and throws if something in it is not on the lists. */
export function clean(root: Element) {
    for (const element of root.querySelectorAll('*')) {
        const refuse = (what: string) => {
            throw new Error(
                `A result on the landing page must not have ${what}. The lists are in cuts.ts.`,
            )
        }
        if (!ELEMENTS.includes(element.localName)) refuse(`<${element.localName}>`)
        for (const { name, value } of [...element.attributes]) {
            if (name === 'href' && OUTSIDE.test(value)) refuse(`the address ${value}`)
            if (name === 'style' && LOADS.test(value)) refuse(`the style ${value}`)
            if (DROPPED.test(name) || (name === 'class' && !value)) element.removeAttribute(name)
            else if (!KEPT.includes(name)) refuse(`the attribute ${name}`)
        }
    }
    const comments = document.createTreeWalker(root, NodeFilter.SHOW_COMMENT)
    const found: Comment[] = []
    while (comments.nextNode()) found.push(comments.currentNode as Comment)
    for (const comment of found) comment.remove()
}

/** Reads the finished HTML as a browser does, because it can become other elements then. */
function check(html: string) {
    const root = document.createElement('div')
    root.innerHTML = html
    clean(root)
    if (root.innerHTML !== html) throw new Error(`A browser would change this result: ${html}`)
    return html
}

/** Writes what is chosen and typed into the attributes, as HTML has only those. */
function keepState(root: Element) {
    for (const field of root.querySelectorAll('input')) {
        if (/^(checkbox|radio)$/.test(field.type)) {
            field.toggleAttribute('checked', field.checked)
            field.removeAttribute('value')
        } else field.setAttribute('value', field.value)
    }
    for (const field of root.querySelectorAll('textarea')) field.textContent = field.value
    for (const option of root.querySelectorAll('option')) {
        option.toggleAttribute('selected', option.selected)
    }
}

/** Finds one element anywhere on the page. The error of `get()` would print all of the page. */
function find(selector: string) {
    const found = new DOMWrapper(document.body).find<HTMLElement>(selector)
    if (!found.exists()) throw new Error(`Nothing in the result matches ${selector}`)
    return found
}

async function act(action: CutAction) {
    if ('click' in action) await find(action.click).trigger('click')
    else {
        const field = find(action.fill)
        await field.setValue(action.with)
        await field.trigger('blur')
    }
    await vi.advanceTimersByTimeAsync(1000)
}

/** The colors that a stylesheet of a lesson sets for a theme, as text for a `style`. */
function colorsOf(css: string, theme: 'light' | 'dark') {
    const isFor = { light: ':root', dark: `[data-theme='dark']` }
    const colors = new Map<string, string>()
    for (const [, selector, text] of css.matchAll(/^([^@{}\s][^{}]*?)\s*\{([^{}]*)\}/gm)) {
        if (selector !== isFor.light && selector !== isFor[theme]) continue
        for (const [, name, value] of text.matchAll(/(--[\w-]+):\s*([^;]+);/g)) {
            colors.set(name, value)
        }
    }
    if (!colors.size) throw new Error('The stylesheet in `themes` sets no variables in `:root`')
    return [...colors].map(([name, value]) => `${name}: ${value}`).join('; ')
}

/** Returns the HTML of the result, as `cut` of the track describes it. */
export async function makeCut(track: LearnTrack): Promise<string> {
    const { cut } = track
    if (!cut) {
        throw new Error(
            `The track "${track.id}" is ready, but has no \`cut\` in learn.json. ` +
                'It says which part of its result the landing page shows. See `LearnCut` in learn.ts.',
        )
    }
    const lesson = cut.lesson
        ? track.lessons.find(({ id }) => id === cut.lesson)
        : track.lessons.at(-1)
    if (!lesson) throw new Error(`The \`cut\` of "${track.id}" names no lesson of the track`)

    const solution = solutionOf(`${track.id}/${lesson.folder}`)
    vi.setSystemTime(NOW)
    vi.stubGlobal('fetch', async (address: string) => {
        const file = API[`/public${new URL(address).pathname}`]
        return { ok: !!file, json: async () => JSON.parse(file) }
    })
    const page = mountApp(solution)
    try {
        await vi.advanceTimersByTimeAsync(1000)
        for (const action of cut.do ?? []) await act(action)

        const root = document.createElement('div')
        for (const selector of cut.pick) {
            const { element } = find(selector)
            keepState(element)
            root.append(element.cloneNode(true))
        }
        for (const hidden of root.querySelectorAll('[style*="display: none"]')) hidden.remove()
        for (const selector of cut.drop ?? []) {
            const dropped = root.querySelectorAll(selector)
            if (!dropped.length) throw new Error(`Nothing to drop: ${selector}`)
            for (const element of dropped) element.remove()
        }
        clean(root)
        if (!root.textContent!.trim()) throw new Error(`The result of "${track.id}" is empty`)

        const html = root.innerHTML.replace(/\s+/g, ' ').trim()
        if (!cut.themes) return check(cut.frame ? `<div class="cut-frame">${html}</div>` : html)

        const both = document.createElement('div')
        both.className = 'cut-themes'
        for (const theme of ['light', 'dark'] as const) {
            const half = document.createElement('div')
            half.dataset.theme = theme
            half.setAttribute('style', colorsOf(solution[cut.themes], theme))
            half.innerHTML = html
            both.append(half)
        }
        return check(both.outerHTML)
    } finally {
        page.unmount()
        document.body.innerHTML = ''
        vi.unstubAllGlobals()
    }
}
