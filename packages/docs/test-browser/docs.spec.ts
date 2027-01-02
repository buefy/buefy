import { fileURLToPath } from 'node:url'

import axeCore from 'axe-core'
import { chromium, firefox } from 'playwright'
import type { Browser, Page } from 'playwright'
import { afterAll, afterEach, beforeAll, describe, expect, inject, it } from 'vitest'

import announcement from '@/data/announcement'
import routes from '@/data/routes.json'
import index from '@/search/buildIndex'
import { entriesOf } from '@/components/search/searchPages'
import { measureBundle } from '@/utils/measureBundle'

const themes = ['light', 'dark', 'ocean', 'night']
const PHONE = { width: 390, height: 844 }
const TABLET = { width: 820, height: 1180 }
/** A small desktop, with the sidebar and no room for a third column. */
const LAPTOP = { width: 1024, height: 768 }
/** The narrowest one with the list of the page next to the text. */
const SMALL_DESKTOP = { width: 1280, height: 768 }
const DESKTOP = { width: 1366, height: 768 }

/** One page of each kind. None of them needs data from another site, which `open` blocks. */
const pages = [
    '/',
    '/documentation/start',
    '/documentation/button',
    '/extensions/sortablejs',
    '/learn/first-steps/props',
    '/playground',
]

let browser: Browser
let page: Page
let errors: string[]

beforeAll(async () => {
    if (process.env.TEST_BROWSER === 'firefox') browser = await firefox.launch()
    else {
        const { BROWSER_PATH } = process.env
        browser = await chromium.launch({
            ...(BROWSER_PATH ? { executablePath: BROWSER_PATH } : { channel: 'chrome' }),
            // As wide as on most computers. Phones have none, and need no room for it.
            ignoreDefaultArgs: ['--hide-scrollbars'],
        })
    }
})
afterAll(() => browser?.close())
afterEach(async () => {
    await page.context().close()
    if (errors.length) throw new Error(`The page had errors:\n${errors.join('\n')}`)
})

/** Long enough for the page to scroll first, as it does with a slow connection. */
const FONT_DELAY = 1000

async function open(path: string, viewport = DESKTOP, { slowFonts = false } = {}) {
    const url = new URL(path.slice(1), inject('url'))
    // Without animations, so that axe sees the final colors
    const context = await browser.newContext({ viewport, reducedMotion: 'reduce' })
    // Nothing from other sites, which can be slow or down
    await context.route(
        ({ origin }) => origin !== url.origin,
        (route) => route.abort(),
    )
    if (slowFonts)
        await context.route(/\.woff2?$/, async (route) => {
            await new Promise((resolve) => setTimeout(resolve, FONT_DELAY))
            // The page may be closed by now
            await route.continue().catch(() => {})
        })
    page = await context.newPage()
    errors = []
    page.on('pageerror', (error) => errors.push(String(error)))
    // The page counts as loaded when its fonts are there
    await page.goto(url.href, { waitUntil: slowFonts ? 'commit' : 'load' })
    await page.locator('main h1').first().waitFor()
}

/** An example of Table loads data from another site, which `open` blocks. */
function ignoreFetchErrors() {
    errors = errors.filter((error) => !/Failed to fetch|NetworkError/.test(error))
}

const nextFrame = () =>
    page.evaluate(
        () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
    )

/** Without transitions, as the site does it, or axe would still see colors of the last theme. */
const setTheme = (theme: string) =>
    page.evaluate(async (name) => {
        const root = document.documentElement
        root.classList.add('no-transition')
        root.setAttribute('data-theme', name)
        // The class is only for what is inside of <html>, whose own background fades to the new one
        const fades = root.getAnimations().filter((fade) => fade instanceof CSSTransition)
        await Promise.allSettled(fades.map(({ finished }) => finished))
    }, theme)

/** Returns what axe finds in all themes, as `theme rule: element`. */
async function findFaults(selector: string) {
    await page.evaluate(axeCore.source)
    const faults: string[] = []
    for (const theme of themes) {
        await setTheme(theme)
        for (const fault of await runAxe(selector)) faults.push(`${theme} ${fault}`)
    }
    return faults
}
const runAxe = (selector: string) =>
    page.evaluate(async (include) => {
        const { axe } = window as unknown as { axe: typeof axeCore }
        const { violations } = await axe.run({ include: [include] })
        return violations.flatMap(({ id, nodes }) => nodes.map(({ html }) => `${id}: ${html}`))
    }, selector)

/** Fails if the focus doesn't get there. */
const waitForFocus = (selector: string) =>
    page.waitForFunction((s) => document.activeElement?.matches(s), selector, { timeout: 10_000 })

const isSearchOpen = () => page.locator('.search-dialog').isVisible()

describe.each(pages)('%s', (path) => {
    it('has the search, which gives the focus back', async () => {
        await open(path)
        await page.keyboard.press('Control+k')
        await waitForFocus('.search-dialog input')
        await page.keyboard.type('c++')
        await page.getByText('No results for “c++”').waitFor()
        await page.keyboard.press('Escape')
        await waitForFocus('.docs-search-button')
        await expect.poll(isSearchOpen).toBe(false)
    })

    it('has only links that lead somewhere', async () => {
        await open(path)
        const base = new URL(inject('url')).pathname
        const links = await page.$$eval('a[href]', (elements) =>
            elements
                .map((element) => element as HTMLAnchorElement)
                .filter(({ origin }) => origin === location.origin)
                .map(({ pathname, hash, href }) => ({ pathname, hash, href })),
        )
        // Other versions of the docs are in folders of their own
        const own = links.filter(({ pathname }) => pathname.startsWith(base))
        const known = new Set(Object.values(routes).map((route) => route.path))
        const here = new URL(page.url()).pathname
        const ids = new Set(await page.$$eval('[id]', (elements) => elements.map(({ id }) => id)))
        expect(own.length).toBeGreaterThan(5)
        const dead = own.filter(({ pathname, hash }) => {
            const name = `/${pathname.slice(base.length)}`
            const isPage = known.has(name) || name.includes('.')
            const isMissing = pathname === here && hash && !ids.has(decodeURI(hash.slice(1)))
            return !isPage || isMissing
        })
        expect(dead.map(({ href }) => href)).toEqual([])
    })
})

it('shows the Icon page when the custom icon stylesheets are unavailable', async () => {
    await open('/documentation/icon')
    await page.getByRole('heading', { name: 'Icon', exact: true }).waitFor()
    await page.getByRole('heading', { name: 'Custom Icon Pack' }).waitFor()
    await page.getByRole('link', { name: 'ionicons', exact: true }).waitFor()
    await page.getByRole('link', { name: 'unicons', exact: true }).waitFor()
    await expect
        .poll(() => page.getByRole('heading', { name: 'Icon Aliases' }).isVisible())
        .toBe(true)
})

it.each(['/', '/documentation/button', '/learn/first-steps/props'])(
    '%s never scrolls sideways',
    async (path) => {
        await open(path)
        const tooWide: number[] = []
        // The links in the navbar change their size between 1024 and 1240 px
        for (const width of [320, 390, 820, 1024, 1032, 1100, 1200, 1201, 1240, 1241, 1366]) {
            await page.setViewportSize({ width, height: 700 })
            await nextFrame()
            const isTooWide = await page.evaluate(() => {
                const { scrollWidth, clientWidth } = document.documentElement
                return scrollWidth > clientWidth
            })
            if (isTooWide) tooWide.push(width)
        }
        expect(tooWide).toEqual([])
    },
)

describe('the search', () => {
    it('has no faults in any theme', async () => {
        await open('/documentation/button')
        await page.keyboard.press('/')
        for (const term of ['', 'date', 'sticky-header', 'c++']) {
            await page.locator('.search-dialog input').fill(term)
            expect(await findFaults('.search-dialog')).toEqual([])
        }
    })

    it('opens a page with the keyboard and puts the focus on its title', async () => {
        await open('/')
        await page.keyboard.press('Control+k')
        await waitForFocus('.search-dialog input')
        await page.keyboard.type('tree')
        await page.locator('.search-dialog [role=option]').first().waitFor()
        await page.keyboard.press('Enter')
        await page.waitForURL('**/documentation/tree')
        await waitForFocus('h1')
        await expect.poll(isSearchOpen).toBe(false)
    })
})

describe('the code of an example', () => {
    const inCode = () => page.evaluate(() => !!document.activeElement?.closest('.codeview'))

    it.each([PHONE, DESKTOP])('can be copied with a click at $width px', async (viewport) => {
        await open('/documentation/button', viewport)
        // Firefox has no such permission, and needs none to write
        const isFirefox = process.env.TEST_BROWSER === 'firefox'
        if (!isFirefox) {
            await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
        }
        const example = page.locator('.example').first()
        await example.getByRole('button', { name: 'Show code' }).click()
        const copy = example.getByRole('button', { name: 'Copy' })
        expect((await copy.boundingBox())!.height).toBeGreaterThanOrEqual(24)
        await copy.click()
        await page.getByText('Copied to clipboard!').waitFor()
        if (isFirefox) return
        const copied = await page.evaluate(() => navigator.clipboard.readText())
        expect(copied).toContain('<b-button @click="clickMe">')
    })

    it('has one Tab stop while it is hidden', async () => {
        await open('/documentation/button')
        const show = page.getByRole('button', { name: 'Show code' }).first()
        await show.focus()
        await page.keyboard.press('Shift+Tab')
        expect(await inCode()).toBe(false)
        await page.keyboard.press('Tab')
        await waitForFocus('.codeview-showcode')
        await page.keyboard.press('Tab')
        expect(await inCode()).toBe(false)
    })

    it('can be shown, copied and hidden with the keyboard', async () => {
        await open('/documentation/button')
        await page.getByRole('button', { name: 'Show code' }).first().focus()
        await page.keyboard.press('Enter')
        await waitForFocus('.copy-code')
        await page.keyboard.press('Enter')
        await page.getByText('Copied to clipboard!').waitFor()
        await page.keyboard.press('Tab')
        await page.keyboard.press('Enter')
        await waitForFocus('.codeview-showcode')
        expect(await page.locator('.copy-code').count()).toBe(0)
    })
})

describe('what has to stand out from its background', () => {
    /**
     * The contrast of a color with what is behind the element, at the worst place of a gradient.
     *
     * @param color - `outline` is the ring of the focus. It can be inside or around the element.
     */
    const contrastOf = (selector: string, color: 'outline' | 'text') =>
        page.evaluate(
            ([query, kind]) => {
                const element = document.querySelector(query)!
                const context = document.createElement('canvas').getContext('2d')!
                const channels = (text: string) => {
                    context.clearRect(0, 0, 1, 1)
                    context.fillStyle = text
                    context.fillRect(0, 0, 1, 1)
                    return [...context.getImageData(0, 0, 1, 1).data]
                }
                const luminance = (text: string) => {
                    const [r, g, b] = channels(text).map((value) => {
                        const part = value / 255
                        return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4
                    })
                    return 0.2126 * r + 0.7152 * g + 0.0722 * b
                }
                const style = getComputedStyle(element)
                const isAround = kind === 'outline' && parseFloat(style.outlineOffset) >= 0
                let box = isAround ? element.parentElement : element
                let behind: string[] = []
                for (; box && !behind.length; box = box.parentElement) {
                    const { backgroundColor, backgroundImage } = getComputedStyle(box)
                    behind = backgroundImage.match(/rgb\([^)]+\)/g) ?? []
                    if (!behind.length && channels(backgroundColor)[3] === 255) {
                        behind = [backgroundColor]
                    }
                }
                if (kind === 'outline' && style.outlineStyle === 'none') return 1
                const front = luminance(kind === 'outline' ? style.outlineColor : style.color)
                return Math.min(
                    ...behind.map((text) => {
                        const back = luminance(text)
                        return (Math.max(front, back) + 0.05) / (Math.min(front, back) + 0.05)
                    }),
                )
            },
            [selector, color] as const,
        )

    it.each(themes.flatMap((theme) => ['/', '/documentation/button'].map((path) => [theme, path])))(
        'includes the focus in the %s theme on %s',
        async (theme, path) => {
            await open(path)
            await setTheme(theme)
            const weak: string[] = []
            for (let stop = 0; stop < 130; stop++) {
                await page.keyboard.press('Tab')
                // The ring of a switch is around its picture, and examples look as in an app
                const name = await page.evaluate(() => {
                    const element = document.activeElement!
                    const isChecked = element.matches(':is(a, button):not(.example-component *)')
                    return isChecked ? element.outerHTML.slice(0, 120) : ''
                })
                if (name && (await contrastOf(':focus', 'outline')) < 3) weak.push(name)
            }
            expect(weak).toEqual([])
        },
    )

    it('includes the burger in every theme', async () => {
        await open('/', PHONE)
        const weak: string[] = []
        for (const isOpen of [false, true]) {
            if (isOpen) await page.locator('.navbar-burger').click()
            for (const theme of themes) {
                await setTheme(theme)
                await nextFrame()
                const contrast = await contrastOf('.navbar-burger', 'text')
                if (contrast < 3) weak.push(`${theme}: ${contrast}`)
            }
        }
        expect(weak).toEqual([])
    })

    it.each(['/documentation/start', '/documentation/sass', '/documentation/icon'])(
        'includes the links in the text of %s',
        async (path) => {
            await open(path)
            const plain = await page.$$eval(
                '.docs-main :is(p, td) a:not(.button, .api-row-link, .example-component *)',
                (links) =>
                    links
                        .filter((link) => getComputedStyle(link).textDecorationLine === 'none')
                        .map(({ outerHTML }) => outerHTML),
            )
            expect(plain).toEqual([])
        },
    )
})

describe('the components in an example', () => {
    it.each(['light', 'night'])('get no ring from the site in the %s theme', async (theme) => {
        await open('/documentation/button')
        await setTheme(theme)
        await page.getByRole('button', { name: 'Show code' }).first().focus()
        await page.keyboard.press('Shift+Tab')
        await waitForFocus('.example-component .button')
        const styleOf = (selector: string) =>
            page.$eval(selector, (element) => {
                const style = getComputedStyle(element)
                const partsOf = (name: string) =>
                    ['h', 's', 'l'].map((part) => style.getPropertyValue(`--bulma-${name}-${part}`))
                return {
                    outline: style.outlineStyle,
                    focus: partsOf('focus'),
                    link: partsOf('link'),
                }
            })
        const live = await styleOf(':focus')
        expect(live.outline).toBe('none')
        expect(live.focus).toEqual(live.link)
        await page.keyboard.press('Tab')
        expect((await styleOf(':focus')).outline).toBe('solid')
    })

    it('get no ring in a dialog either', async () => {
        await open('/documentation/dialog')
        await page.getByRole('button', { name: 'Launch confirm (default)' }).focus()
        await page.keyboard.press('Enter')
        await waitForFocus('.dialog .button')
        expect(await page.$eval(':focus', (button) => getComputedStyle(button).outlineStyle)).toBe(
            'none',
        )
    })

    it('get no underline from the site', async () => {
        await open('/documentation/collapse')
        const lines = await page.$$eval('.example-component .content > a', (links) =>
            links.map((link) => getComputedStyle(link).textDecorationLine),
        )
        expect(lines).toEqual(['none'])
    })
})

it('only moves the slides of a carousel while its switch is on', async () => {
    await open('/documentation/carousel')
    const places = () =>
        page.$$eval('.example-component .carousel .indicator-item', (items) =>
            items.map((item) => item.getAttribute('aria-current')).join(),
        )
    const autoplay = page.locator('.example').getByLabel('Autoplay', { exact: true }).first()
    const interval = 3000
    const atStart = await places()
    await page.waitForTimeout(2 * interval)
    expect(await places()).toBe(atStart)
    await autoplay.focus()
    await page.keyboard.press('Space')
    await expect.poll(places, { timeout: 2 * interval }).not.toBe(atStart)
    await page.keyboard.press('Space')
    const atStop = await places()
    await page.waitForTimeout(2 * interval)
    expect(await places()).toBe(atStop)
})

it('gives the same size of Buefy on each page, as it is in the files', async () => {
    const { script, styles } = measureBundle(fileURLToPath(new URL('../..', import.meta.url)))
    await open('/')
    const text = () => page.locator('main').innerText()
    expect(await text()).toContain(`${script} of script and ${styles} of styles`)
    for (const [path, sizes] of [
        ['documentation/start', [script, styles]],
        ['documentation/sass', [styles]],
    ] as const) {
        await page.goto(new URL(path, inject('url')).href)
        await page.locator('main h1').first().waitFor()
        for (const size of sizes) await expect.poll(text).toContain(size)
    }
})

async function searchFor(term: string) {
    await page.keyboard.press('Control+k')
    await waitForFocus('.search-dialog input')
    await page.keyboard.type(term)
    await page.locator('.search-dialog [role=option]').first().waitFor()
}
/** The distance from the top of the window, once it no longer changes. */
async function topOf(selector: string) {
    const measure = () =>
        page.locator(selector).evaluate((element) => element.getBoundingClientRect().top)
    let top = NaN
    await expect
        .poll(
            async () => {
                const last = top
                top = await measure()
                return top === last
            },
            { interval: 200 },
        )
        .toBe(true)
    return top
}
/** How far a heading is from where a link to it ends, once the fonts are there and nothing moves. */
async function missedBy(id: string) {
    await page.evaluate(() => document.fonts.ready)
    // As long as the site may take to correct the place
    await page.waitForTimeout(700)
    return page.locator(`#${id}`).evaluate((heading) => {
        const px = (value: string) => parseFloat(value) || 0
        const { scrollPaddingTop } = getComputedStyle(document.documentElement)
        const { scrollMarginTop } = getComputedStyle(heading)
        const place = px(scrollPaddingTop) + px(scrollMarginTop)
        return Math.abs(heading.getBoundingClientRect().top - place)
    })
}

/** Whether a place is near the top of the window. Fails if it doesn't get the focus. */
async function isAtPlace(id: string) {
    await waitForFocus(`#${id}`)
    const top = await topOf(`#${id}`)
    return top > -1 && top < 150
}

describe('what the search finds in the pages', () => {
    it('loads when the search opens, and not before', async () => {
        await open('/documentation/button')
        const files: string[] = []
        page.on('request', (request) => files.push(new URL(request.url()).pathname))
        await page.waitForTimeout(500)
        const isIndex = (file: string) => file.includes('search-index')
        expect(files.some(isIndex)).toBe(false)
        await searchFor('date')
        expect(files.filter(isIndex)).toHaveLength(1)
    })

    it('opens a section and a row of another page, and of the same one', async () => {
        await open('/')
        await searchFor('date range')
        await page.keyboard.press('Enter')
        await page.waitForURL('**/documentation/datepicker#select-a-range-of-dates')
        expect(await isAtPlace('select-a-range-of-dates')).toBe(true)
        await searchFor('sticky-header')
        await page.getByText('Prop of Table', { exact: true }).first().waitFor()
        await page.keyboard.press('Enter')
        await page.waitForURL('**/documentation/table#api-table-prop-sticky-header')
        expect(await isAtPlace('api-table-prop-sticky-header')).toBe(true)
        await searchFor('page-change')
        await page.keyboard.press('Enter')
        expect(await isAtPlace('api-table-event-page-change')).toBe(true)
        ignoreFetchErrors()
    })

    it('opens the tab of a section', async () => {
        await open('/documentation/button')
        await searchFor('cdn links')
        await page.keyboard.press('Enter')
        expect(await isAtPlace('cdn-links')).toBe(true)
    })

    // With less motion, a margin above the section gets its size some frames after the page opens
    it('scrolls to a section only when its position is final', async () => {
        await open('/documentation/button')
        await searchFor('next steps')
        await page.keyboard.press('Enter')
        await page.waitForURL('**/documentation/start#next-steps')
        await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0)
        expect(Math.abs(await topOf('#next-steps'))).toBeLessThan(2)
    })

    it('still finds the pages when the index does not load', async () => {
        await open('/documentation/button')
        await page.route('**/*search-index*', (route) => route.abort())
        await searchFor('tree')
        await page.getByText('Only the titles of the pages loaded').waitFor()
        expect(await findFaults('.search-dialog')).toEqual([])
        await page.keyboard.press('Enter')
        await page.waitForURL('**/documentation/tree')
        await waitForFocus('h1')
    })

    it('has only places that exist', { timeout: 300_000 }, async () => {
        await open('/')
        // The page of Icon doesn't open without the fonts from two other sites
        await page.route(/^https:.*\.css$/, (route) => route.fulfill({ contentType: 'text/css' }))
        const isAnchor = (path: string) => path.includes('#')
        const missing: string[] = []
        for (const { path, title } of Object.values(routes)) {
            const name = path.slice(1)
            if (!(name in index)) continue
            // Everything that the search can say about this page
            const wanted = [
                ...new Set(
                    [...entriesOf(name, index)].map(({ item }) => item.path).filter(isAnchor),
                ),
            ].map((address) => address.split('#')[1])
            await page.goto(new URL(name, inject('url')).href)
            await page.locator('main h1').first().waitFor()
            const findMissing = () =>
                page.evaluate((ids) => ids.filter((id) => !document.getElementById(id)), wanted)
            // A part of the page may come later
            for (let wait = 0; wait < 10 && (await findMissing()).length; wait++) {
                await page.waitForTimeout(200)
            }
            missing.push(...(await findMissing()).map((id) => `${title}: ${id}`))
        }
        ignoreFetchErrors()
        expect(missing).toEqual([])
    })
})

describe('a link to a row of the API', () => {
    const isTabOpen = (name: string) =>
        page.locator('.api-view .tabs li.is-active', { hasText: name }).first().isVisible()

    it.each([DESKTOP, PHONE])('opens its tab at $width px', async (viewport) => {
        await open('/documentation/table#api-table-event-page-change', viewport)
        expect(await isAtPlace('api-table-event-page-change')).toBe(true)
        expect(await isTabOpen('Events')).toBe(true)
        expect(await page.locator('.is-linked').count()).toBe(1)
        ignoreFetchErrors()
    })

    it('works with the keyboard, back and forward', async () => {
        await open('/documentation/dropdown')
        const link = page.getByRole('link', { name: 'Link to prop position', exact: true })
        await link.focus()
        await page.keyboard.press('Enter')
        await page.waitForURL('**/dropdown#api-dropdown-prop-position')
        expect(await isAtPlace('api-dropdown-prop-position')).toBe(true)
        // Playwright would scroll to the link, and the way back ends where the page was then
        await page
            .locator('.sidebar nav a[href$="/tabs"]')
            .evaluate((element: HTMLElement) => element.click())
        await page.waitForURL('**/tabs')
        await waitForFocus('h1')
        await page.goBack()
        expect(await isAtPlace('api-dropdown-prop-position')).toBe(true)
        await page.goForward()
        await waitForFocus('h1')
    })

    it('has no faults in any theme', async () => {
        await open('/documentation/dropdown#api-dropdown-prop-position')
        expect(await isAtPlace('api-dropdown-prop-position')).toBe(true)
        expect(await findFaults('.api-view .b-tabs')).toEqual([])
    })
})

describe('the button that opens an example in the Playground', () => {
    const result = () => page.frameLocator('iframe[title]').first().locator('body')

    it.each([DESKTOP, PHONE])('shows the code and the result at $width px', async (viewport) => {
        await open('/documentation/button', viewport)
        const button = page.getByRole('button', { name: 'Open “Sizes” in the Playground' })
        await button.focus()
        await page.keyboard.press('Enter')
        await page.waitForURL('**/playground')
        await waitForFocus('h1')
        const note = page.locator('.playground-note')
        expect(await note.innerText()).toBe('This is the example “Sizes” from the page “Button”.')
        await page.locator('.cm-content', { hasText: 'is-medium' }).waitFor()
        const tab = page.getByRole('tab', { name: 'Result' })
        if (viewport === PHONE) await tab.click()
        await result().getByRole('button', { name: 'Medium' }).waitFor()
    })

    it('is missing where the Playground lacks something', async () => {
        await open('/documentation/button')
        // One of the six examples needs a router
        expect(await page.locator('.example').count()).toBe(6)
        expect(await page.getByRole('button', { name: /in the Playground/ }).count()).toBe(5)
    })

    it('has no faults in any theme', async () => {
        await open('/documentation/button')
        await page
            .getByRole('button', { name: /in the Playground/ })
            .first()
            .focus()
        expect(await findFaults('.example > .button-container')).toEqual([])
    })
})

describe('the list of what is on a page', () => {
    const list = () => page.getByRole('navigation', { name: 'On this page' })
    const mark = () => page.locator('.on-this-page [aria-current=location]').textContent()

    it('is next to the text on a wide window, and follows the page', async () => {
        await open('/documentation/table')
        const text = (await page.locator('.docs-main .api-view').boundingBox())!
        expect(text.width).toBeGreaterThanOrEqual(720)
        await list().getByRole('link', { name: 'Checkable' }).click()
        expect(await isAtPlace('checkable')).toBe(true)
        await expect.poll(mark).toBe('Checkable')
        await page.locator('#footer').evaluate((heading) => heading.scrollIntoView())
        await expect.poll(mark).toBe('Footer')
        // It came along
        expect(await topOf('.on-this-page nav')).toBeLessThan(1)
        await page.evaluate(() => window.scrollTo(0, 0))
        await expect.poll(() => page.locator('.on-this-page [aria-current]').count()).toBe(0)
        ignoreFetchErrors()
    })

    it.each([LAPTOP, SMALL_DESKTOP, DESKTOP])(
        'leaves every column of the API tables in reach at $width px',
        async (viewport) => {
            // The ones with the widest tables
            for (const name of ['taginput', 'autocomplete']) {
                if (name !== 'taginput') await page.context().close()
                await open(`/documentation/${name}`, viewport)
                await page.locator('.api-view table').first().waitFor()
                const cut = await page.locator('.api-view table').evaluateAll((tables) =>
                    tables
                        .filter((table) => table.getClientRects().length)
                        .map((table) => {
                            // As far as a reader can scroll, which a hidden overflow doesn't allow
                            for (let box = table.parentElement; box; box = box.parentElement)
                                if (/auto|scroll/.test(getComputedStyle(box).overflowX))
                                    box.scrollLeft = box.scrollWidth
                            const main = table.closest('.docs-main')!.getBoundingClientRect()
                            return table.getBoundingClientRect().right - main.right
                        }),
                )
                expect(cut.length).toBeGreaterThan(0)
                expect(Math.max(...cut)).toBeLessThan(1)
            }
        },
    )

    it.each([PHONE, TABLET, LAPTOP])('opens with a button at $width px', async (viewport) => {
        await open('/documentation/table', viewport)
        const button = page.getByRole('button', { name: 'On this page' })
        expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44)
        expect(await list().isVisible()).toBe(false)
        await button.focus()
        await page.keyboard.press('Enter')
        await list().waitFor()
        await page.keyboard.press('Tab')
        await waitForFocus('.on-this-page li:first-child a')
        await page.keyboard.press('Escape')
        await waitForFocus('.on-this-page-button')
        await expect.poll(() => list().isVisible()).toBe(false)

        await button.click()
        await list().getByRole('link', { name: 'Toggle columns' }).click()
        expect(await isAtPlace('toggle-columns')).toBe(true)
        expect(await list().isVisible()).toBe(false)
        ignoreFetchErrors()
    })

    it('opens the tab of a section', async () => {
        await open('/documentation/start')
        await list().getByRole('link', { name: 'CDN links' }).click()
        expect(await isAtPlace('cdn-links')).toBe(true)
    })

    it('follows to another page, and is gone where there is little to list', async () => {
        await open('/documentation/button')
        const texts = () => list().getByRole('link').allTextContents()
        expect(await texts()).toContain('Types and states')
        await page.locator('.sidebar nav a[href$="/tabs"]').click()
        await page.waitForURL('**/tabs')
        await waitForFocus('h1')
        expect(await texts()).not.toContain('Types and states')
        await page.locator('.sidebar nav a[href$="/navbar"]').click()
        await page.waitForURL('**/navbar')
        await waitForFocus('h1')
        expect(await list().count()).toBe(0)
    })

    it.each([PHONE, LAPTOP, DESKTOP])('moves nothing at $width px', async (viewport) => {
        await open('/documentation/button', viewport)
        await page.waitForTimeout(500)
        const shift = await page.evaluate(
            () =>
                new Promise<number>((resolve) => {
                    // Firefox can't tell
                    if (!PerformanceObserver.supportedEntryTypes.includes('layout-shift')) {
                        return resolve(0)
                    }
                    let sum = 0
                    new PerformanceObserver((entries) => {
                        for (const entry of entries.getEntries()) {
                            sum += (entry as unknown as { value: number }).value
                        }
                    }).observe({ type: 'layout-shift', buffered: true })
                    setTimeout(() => resolve(sum), 200)
                }),
        )
        // The fonts still move a word by a pixel or two
        expect(shift).toBeLessThan(0.01)
    })

    it.each([PHONE, LAPTOP, DESKTOP])('has no faults at $width px', async (viewport) => {
        await open('/documentation/button#icons', viewport)
        if (viewport !== DESKTOP) await page.locator('.on-this-page-button').click()
        // On a laptop the button is at the top of the page, above all sections
        if (viewport !== LAPTOP) await page.locator('.on-this-page [aria-current]').waitFor()
        expect(await findFaults('.on-this-page')).toEqual([])
        // Not the heading: the sign of its link is as it is on every heading of the site
        expect(await findFaults('.related-lessons ul')).toEqual([])
    })
})

describe('a link to a section of another page', () => {
    // The fonts load after the first scroll, and change the height of the text above
    it.each([PHONE, LAPTOP, DESKTOP])('ends at its heading at $width px', async (viewport) => {
        await open('/documentation/table#footer', viewport, { slowFonts: true })
        expect(await missedBy('footer')).toBeLessThan(4)
        ignoreFetchErrors()
    })

    it('does so for a link in the list of the page too', async () => {
        await open('/documentation/table', DESKTOP, { slowFonts: true })
        await page
            .getByRole('navigation', { name: 'On this page' })
            .getByRole('link', { name: 'Footer' })
            .click()
        expect(await missedBy('footer')).toBeLessThan(4)
        ignoreFetchErrors()
    })
})

describe('code on its way to the Playground', () => {
    it('stays in a lesson when the browser stores nothing', async () => {
        await open('/learn/first-steps/props')
        await page.evaluate(() => {
            Storage.prototype.setItem = () => {
                throw new DOMException('full', 'QuotaExceededError')
            }
        })
        await page.getByRole('button', { name: 'Open in…' }).click()
        await page.getByRole('menuitem', { name: 'Playground' }).click()
        await page.getByText('the storage of this browser is blocked or full').waitFor()
        expect(page.url()).toContain('/learn/first-steps/props')
    })

    it('stays in the address after a click on Playground in the menu', async () => {
        await open('/documentation/button')
        await page.getByRole('button', { name: 'Open “Sizes” in the Playground' }).click()
        await page.waitForURL('**/playground#code=*')
        // The router only knows the code of an address that the page was opened with
        await page.reload()
        const code = page.locator('.cm-content', { hasText: 'is-medium' })
        await code.waitFor()
        const { href } = new URL(page.url())
        await page.locator('.navbar').getByRole('link', { name: 'Playground' }).click()
        await expect.poll(() => page.url()).toBe(href)
        await page.reload()
        await code.waitFor()
    })
})

describe('the way back to a page', () => {
    // the site waits for the place, in case it is built late
    it('leaves a reader alone who scrolls while an old address looks for its place', async () => {
        await open('/documentation/field#no-such-place')
        await page.waitForTimeout(2500)
        await page.evaluate(() => window.scrollTo(0, 3000))
        await page.evaluate(() =>
            document.querySelector<HTMLElement>('a[href$="/documentation/tag"]')!.click(),
        )
        await waitForFocus('h1')
        await page.goBack()
        await page.getByRole('heading', { level: 1, name: 'Field' }).waitFor()
        await page.waitForTimeout(300)
        await page.evaluate(() => window.scrollTo(0, 250))
        await page.waitForTimeout(2500)
        expect(await page.evaluate(() => window.scrollY)).toBe(250)
    })

    it.each([PHONE, DESKTOP])('ends where the reader was at $width px', async (viewport) => {
        await open('/documentation/button', viewport)
        const button = page.getByRole('button', { name: /in the Playground/ }).last()
        await button.scrollIntoViewIfNeeded()
        const before = await page.evaluate(() => window.scrollY)
        expect(before).toBeGreaterThan(500)
        await button.click()
        await page.waitForURL('**/playground')
        await page.locator('.playground-note').waitFor()
        await page.goBack()
        await expect
            .poll(() => page.evaluate((y) => Math.abs(window.scrollY - y), before))
            .toBeLessThan(5)
    })
})

describe('the search and other parts of the page', () => {
    it('does not open behind a dialog', async () => {
        await open('/documentation/dialog')
        await page.getByRole('button', { name: 'Launch alert (default)' }).first().click()
        await page.locator('.dialog.modal').waitFor()
        await page.keyboard.press('/')
        await page.keyboard.press('Control+k')
        await page.waitForTimeout(500)
        expect(await isSearchOpen()).toBe(false)
    })

    it('does not open behind a dialog of the browser', async () => {
        await open('/documentation/button')
        await page.evaluate(() => {
            const dialog = document.createElement('dialog')
            dialog.textContent = 'A dialog'
            document.body.append(dialog)
            dialog.showModal()
        })
        await page.keyboard.press('/')
        await page.keyboard.press('Control+k')
        await page.waitForTimeout(500)
        expect(await isSearchOpen()).toBe(false)
    })

    it('can be canceled while it loads', async () => {
        await open('/documentation/button')
        let isAsked = false
        let release = () => {}
        const isReleased = new Promise<void>((resolve) => (release = resolve))
        await page.route('**/SearchDialog*.js', async (route) => {
            isAsked = true
            await isReleased
            await route.continue()
        })
        await page.keyboard.press('/')
        await page.locator('.loading-overlay').waitFor()
        expect(isAsked).toBe(true)
        await page.keyboard.press('Escape')
        await page.locator('.loading-overlay').waitFor({ state: 'detached' })
        release()
        await page.waitForTimeout(500)
        expect(await isSearchOpen()).toBe(false)

        await page.keyboard.press('/')
        await waitForFocus('.search-dialog input')
    })

    it('closes with the back button', async () => {
        await open('/documentation/button')
        await page.locator('.sidebar nav a[href$="/tabs"]').click()
        await page.waitForURL('**/tabs')
        await page.keyboard.press('/')
        await waitForFocus('.search-dialog input')
        await page.goBack()
        await expect.poll(isSearchOpen).toBe(false)
        await waitForFocus('h1')
    })

    it('stays closed while the customizer is open, and covers its button', async () => {
        await open('/documentation/button')
        await page.locator('.customizer-toggle').click()
        await page.locator('.customizer-panel[open]').waitFor()
        await page.keyboard.press('Control+k')
        await page.waitForTimeout(500)
        expect(await isSearchOpen()).toBe(false)

        await page.keyboard.press('Escape')
        await waitForFocus('.customizer-toggle')
        await page.keyboard.press('Control+k')
        await waitForFocus('.search-dialog input')
        await expect.poll(() => page.locator('.customizer-toggle').isVisible()).toBe(false)
        await page.keyboard.press('Escape')
        await waitForFocus('.customizer-toggle')
    })
})

describe.each([PHONE, TABLET])('the docs menu at $width px', (viewport) => {
    it('is at the top of the page, next to the search', async () => {
        await open('/documentation/button', viewport)
        for (const name of ['Docs menu', 'Search the docs']) {
            const box = await page.getByRole('button', { name }).boundingBox()
            expect(box!.y).toBeLessThan(120)
            expect(box!.height).toBeGreaterThanOrEqual(44)
            expect(box!.width).toBeGreaterThanOrEqual(44)
        }
    })

    it('works with the keyboard and comes along when the page scrolls', async () => {
        await open('/documentation/button', viewport)
        const scrollY = () => page.evaluate(() => Math.round(window.scrollY))
        await page.evaluate(() => window.scrollTo(0, 3000))
        // `click()` of Playwright scrolls by itself. The button is at the top left now.
        await page.mouse.click(60, 20)
        await waitForFocus('.docs-drawer [aria-current=page]')
        await page.keyboard.press('Escape')
        await waitForFocus('.docs-bar-button')
        // Text wraps again when the scrollbar goes and comes, so not exactly
        expect(Math.abs((await scrollY()) - 3000)).toBeLessThan(50)

        await page.keyboard.press('Enter')
        await waitForFocus('.docs-drawer [aria-current=page]')
        await page.keyboard.press('Shift+Tab')
        await page.keyboard.press('Enter')
        await page.waitForURL((url) => !url.pathname.endsWith('/button'))
        await waitForFocus('h1')
    })

    it('keeps the focus after a double click and when the window gets wider', async () => {
        await open('/documentation/button', viewport)
        await page.getByRole('button', { name: 'Docs menu' }).dblclick()
        await page.waitForTimeout(500)
        const hasFocus = () => page.evaluate(() => document.activeElement !== document.body)
        expect(await hasFocus()).toBe(true)

        if (!(await page.locator('.docs-drawer').isVisible())) {
            await page.getByRole('button', { name: 'Docs menu' }).click()
        }
        await waitForFocus('.docs-drawer, .docs-drawer *')
        await page.setViewportSize(DESKTOP)
        await waitForFocus('.sidebar [aria-current=page]')
    })

    it.each(['navbar', 'dropdown'])('stays above the examples of %s', async (name) => {
        await open(`/documentation/${name}`, viewport)
        const covering = await page.evaluate(async () => {
            const found: string[] = []
            for (let y = 200; y < document.documentElement.scrollHeight; y += 40) {
                window.scrollTo(0, y)
                await new Promise(requestAnimationFrame)
                for (let x = 5; x < innerWidth - 20; x += 40) {
                    const element = document.elementFromPoint(x, 20)
                    if (!element?.closest('.docs-bar')) found.push(`${y}: ${element?.outerHTML}`)
                }
            }
            return found
        })
        expect(covering).toEqual([])
    })

    it('does not cover the section of a link', async () => {
        await open('/documentation/button#sizes', viewport)
        const boxOf = async (selector: string) => (await page.locator(selector).boundingBox())!
        await expect.poll(async () => (await boxOf('#sizes')).y).toBeLessThan(100)
        const bar = await boxOf('.docs-bar')
        expect((await boxOf('#sizes')).y).toBeGreaterThanOrEqual(bar.y + bar.height)
    })

    it('has no faults in any theme', async () => {
        await open('/documentation/button', viewport)
        expect(await findFaults('.docs-bar')).toEqual([])
        await page.getByRole('button', { name: 'Docs menu' }).click()
        await waitForFocus('.docs-drawer [aria-current=page]')
        await page.locator('.docs-drawer nav a').nth(3).hover()
        expect(await findFaults('.docs-drawer')).toEqual([])
    })
})

describe('a lesson', () => {
    const LESSON = '/learn/first-steps/first-component'

    /** Whether the line around an element with the focus is inside each parent that cuts it off. */
    const isFocusLineVisible = () =>
        page.evaluate(() => {
            const element = document.activeElement!
            const { outlineStyle, outlineWidth, outlineOffset } = getComputedStyle(element)
            const size = parseFloat(outlineWidth) + parseFloat(outlineOffset)
            if (outlineStyle === 'none' || size <= 0) return false
            const box = element.getBoundingClientRect()
            for (let parent = element.parentElement; parent; parent = parent.parentElement) {
                if (getComputedStyle(parent).overflow === 'visible') continue
                if (parent === document.body || parent === document.documentElement) break
                const edge = parent.getBoundingClientRect()
                if (box.top - size < edge.top || box.bottom + size > edge.bottom) return false
                if (box.left - size < edge.left || box.right + size > edge.right) return false
            }
            return true
        })

    it.each([PHONE, DESKTOP])(
        'starts with the task, in view at $width x $height',
        async (viewport) => {
            await open(LESSON, viewport)
            const step = page.locator('.lesson ol > li').first()
            await step.waitFor()
            const { y } = (await step.boundingBox())!
            expect(y).toBeLessThan(viewport.height * 0.6)
        },
    )

    it.runIf(announcement.enabled)('has no announcement, unlike the list', async () => {
        await open(LESSON)
        await page.clock.setFixedTime(announcement.startsAt)
        await page.reload()
        await page.locator('.lesson ol').waitFor()
        expect(await page.locator('.site-announcement').count()).toBe(0)
        await page.goto(new URL('learn', inject('url')).href)
        await expect.poll(() => page.locator('.site-announcement').isVisible()).toBe(true)
    })

    it.each([PHONE, DESKTOP])('has a short way to the code at $width px', async (viewport) => {
        await open(LESSON, viewport)
        await page.locator('.lesson ol').waitFor()
        await page.keyboard.press('Tab')
        await page.keyboard.press('Enter')
        await page.keyboard.press('Tab')
        await waitForFocus('[href="#code-view"]')
        await page.keyboard.press('Enter')
        const code = page.locator('.cm-content')
        await expect
            .poll(() => code.evaluateAll(([e]) => !!e && e === document.activeElement))
            .toBe(true)
    })

    it('lets Tab leave the code after Esc, however long that takes', async () => {
        await open(LESSON)
        const code = page.locator('.cm-content')
        await code.click()
        const before = await code.innerText()
        await page.keyboard.press('Escape')
        await page.waitForTimeout(2500)
        await page.keyboard.press('Tab')
        expect(await page.evaluate(() => !!document.activeElement?.closest('.cm-editor'))).toBe(
            false,
        )
        expect(await code.innerText()).toBe(before)

        // Back in the code, and after any other key, it indents again
        await code.focus()
        await page.keyboard.press('Tab')
        expect(await code.innerText()).not.toBe(before)
        await page.keyboard.press('Escape')
        await page.keyboard.press('ArrowRight')
        await page.keyboard.press('Tab')
        await waitForFocus('.cm-content')

        // CodeMirror's own switch stays on while the reader goes on with the code
        const isMac = await page.evaluate(() => /Mac/.test(navigator.platform))
        const switchTab = isMac ? 'Shift+Alt+KeyM' : 'Control+KeyM'
        await page.keyboard.press(switchTab)
        await page.keyboard.press('ArrowRight')
        const indented = await code.innerText()
        await page.keyboard.press('Tab')
        expect(await page.evaluate(() => !!document.activeElement?.closest('.cm-editor'))).toBe(
            false,
        )
        expect(await code.innerText()).toBe(indented)
        await code.focus()
        await page.keyboard.press(switchTab)
        await page.keyboard.press('Tab')
        await waitForFocus('.cm-content')
        expect(await code.innerText()).not.toBe(indented)
    })

    it('shows the focus on the track and on the tabs of a phone', async () => {
        await open(LESSON, PHONE)
        await page.locator('.lesson ol').waitFor()
        await page.locator('.navbar-burger').focus()
        await page.locator('.lesson-bar .breadcrumb li:last-child a').focus()
        await page.keyboard.press('Shift+Tab')
        await page.keyboard.press('Tab')
        await waitForFocus('.lesson-bar .breadcrumb a')
        expect(await isFocusLineVisible()).toBe(true)
        await page.locator('.view-tabs [aria-selected="true"]').focus()
        for (let i = 0; i < 3; i++) {
            await page.keyboard.press('ArrowRight')
            expect(await isFocusLineVisible()).toBe(true)
        }
    })

    it('says whether the list of lessons is open', async () => {
        await open(LESSON)
        const button = page.getByRole('button', { name: /^Lesson 1 of/ })
        expect(await button.getAttribute('aria-expanded')).toBe('false')
        await button.click()
        await expect.poll(() => button.getAttribute('aria-expanded')).toBe('true')
    })

    it.each([
        ['at 320 px', 320, 16],
        ['with text twice as large', 375, 32],
    ])('has a bar that fits %s', async (_name, width, size) => {
        await open('/learn/from-vue-2/v-model', { width, height: 800 })
        await page.addStyleTag({ content: `html { font-size: ${size}px !important }` })
        await page.locator('.lesson-bar').waitFor()
        const cut = await page.$$eval('.lesson-bar, .lesson-bar *', (elements) =>
            elements
                .filter((e) => e.checkVisibility() && !e.closest('.is-sr-only, .dropdown-menu'))
                .filter((e) => {
                    const isCut =
                        getComputedStyle(e).overflowX !== 'visible' &&
                        e.scrollWidth > e.clientWidth + 1
                    return isCut || e.getBoundingClientRect().right > innerWidth
                })
                .map((e) => e.outerHTML.slice(0, 80)),
        )
        expect(cut).toEqual([])
    })
})
