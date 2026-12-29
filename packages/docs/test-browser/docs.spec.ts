import axeCore from 'axe-core'
import { chromium, firefox } from 'playwright'
import type { Browser, Page } from 'playwright'
import { afterAll, afterEach, beforeAll, describe, expect, inject, it } from 'vitest'

import routes from '@/data/routes.json'

const themes = ['light', 'dark', 'ocean', 'night']
const PHONE = { width: 390, height: 844 }
const TABLET = { width: 820, height: 1180 }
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

async function open(path: string, viewport = DESKTOP) {
    const url = new URL(path.slice(1), inject('url'))
    // Without animations, so that axe sees the final colors
    const context = await browser.newContext({ viewport, reducedMotion: 'reduce' })
    // Nothing from other sites, which can be slow or down
    await context.route(
        ({ origin }) => origin !== url.origin,
        (route) => route.abort(),
    )
    page = await context.newPage()
    errors = []
    page.on('pageerror', (error) => errors.push(String(error)))
    await page.goto(url.href)
    await page.locator('main h1').first().waitFor()
}

const nextFrame = () =>
    page.evaluate(
        () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
    )

/** Without transitions, as the site does it, or axe would still see colors of the last theme. */
const setTheme = (theme: string) =>
    page.evaluate((name) => {
        document.documentElement.classList.add('no-transition')
        document.documentElement.setAttribute('data-theme', name)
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

it.each(['/', '/documentation/button', '/learn/first-steps/props'])(
    '%s never scrolls sideways',
    async (path) => {
        await open(path)
        const tooWide: number[] = []
        // The links in the navbar change their size between 1024 and 1200 px
        for (const width of [320, 390, 820, 1024, 1032, 1099, 1100, 1120, 1140, 1141, 1160, 1366]) {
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
        for (const term of ['', 'date', 'c++']) {
            await page.locator('.search-dialog input').fill(term)
            expect(await findFaults('.search-dialog')).toEqual([])
        }
    })

    it('opens a page with the keyboard and puts the focus on its title', async () => {
        await open('/')
        await page.keyboard.press('Control+k')
        await waitForFocus('.search-dialog input')
        await page.keyboard.type('tree')
        await page.locator('[role=option]').first().waitFor()
        await page.keyboard.press('Enter')
        await page.waitForURL('**/documentation/tree')
        await waitForFocus('h1')
        await expect.poll(isSearchOpen).toBe(false)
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

    it('covers the customizer and gives the focus back to its button', async () => {
        await open('/documentation/button')
        await page.locator('.customizer-toggle').click()
        await page.locator('.customizer-panel').waitFor()
        await page.locator('.customizer-toggle').focus()
        await page.keyboard.press('Control+k')
        await waitForFocus('.search-dialog input')
        const isVisible = (part: string) => page.locator(`.customizer-${part}`).isVisible()
        await expect.poll(() => isVisible('panel')).toBe(false)
        await expect.poll(() => isVisible('toggle')).toBe(false)
        await page.keyboard.press('Escape')
        await waitForFocus('.customizer-toggle')
        await expect.poll(() => isVisible('panel')).toBe(true)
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
