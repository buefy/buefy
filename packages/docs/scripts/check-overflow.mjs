/**
 * Looks for content that is cut off at common screen widths, on the pages of the built docs.
 *
 * Usage: `npm run build-only && npm run test:overflow`, with paths behind `--` to check only those.
 * It uses the installed Chrome. Set `BROWSER_PATH` to use another Chromium, and `DOCS_URL` to check
 * docs that are already served, such as the preview of a pull request.
 */
import * as fs from 'node:fs'
import * as path from 'node:path'

import { chromium } from 'playwright'
import { preview } from 'vite'

const root = path.resolve(import.meta.dirname, '..')
const WIDTHS = [320, 390, 820, 1024, 1366]
const PARALLEL = 4

/**
 * Runs in the page. An element is cut off when it reaches over the screen or over a parent that
 * hides what is outside, and no parent before that scrolls.
 */
function findCutOff() {
    const found = new Set()
    const screen = { left: 0, right: document.documentElement.clientWidth }
    const describe = (element) => {
        const example = element.closest('.example-section')?.querySelector('.title')?.textContent
        const name = [element.localName, ...element.classList].slice(0, 3).join('.')
        return `${name}${example === undefined ? '' : ` in the example "${example.trim()}"`}`
    }

    for (const element of document.querySelectorAll('.docs-main *, .home *')) {
        const box = element.getBoundingClientRect()
        const isContent = element.matches('a, button, input, select, textarea, img, td, th, code')
        const hasText = [...element.childNodes].some((n) => n.nodeType === 3 && n.data.trim())
        if (!(isContent || hasText) || box.width < 2 || box.height < 2) continue
        if (element.closest('.codeview, .carousel')) continue // these hide parts on purpose
        if (!element.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue

        let { left, right } = screen
        let scrolls = false
        for (let parent = element.parentElement; parent; parent = parent.parentElement) {
            const { overflowX, textOverflow } = getComputedStyle(parent)
            const area = parent.getBoundingClientRect()
            if (overflowX === 'auto' || overflowX === 'scroll') {
                // Nobody can scroll to what is before the start
                const isRtl = getComputedStyle(parent).direction === 'rtl'
                if (isRtl) right = area.right - parent.scrollLeft
                else left = area.left - parent.scrollLeft
                scrolls = isRtl ? box.right <= right + 2 : box.left >= left - 2
                break
            }
            if (textOverflow === 'ellipsis') {
                scrolls = true
                break
            }
            if (parent.matches('.example-stage')) {
                // The code is next to it, on top of what is outside
                left = Math.max(left, area.left)
                right = Math.min(right, area.right)
            }
            if (overflowX !== 'visible' && parent !== document.body) {
                left = Math.max(left, area.left)
                right = Math.min(right, area.right)
            }
        }
        const pixels = Math.round(Math.max(left - box.left, box.right - right))
        if (!scrolls && pixels > 2) found.add(`${describe(element)} is cut off by ${pixels} px`)
    }

    // A dropdown is on top of the page only on wide screens. Below, it covers the screen.
    for (const popup of matchMedia('(min-width: 1024px)').matches
        ? document.querySelectorAll('.example-component.is-wide .dropdown:not(.is-inline)')
        : []) {
        found.add(`${describe(popup)} would be cut off when it opens, because the example scrolls`)
    }
    return [...found]
}

const routes = JSON.parse(fs.readFileSync(path.join(root, 'src/data/routes.json'), 'utf8'))
const paths = process.argv.slice(2)
if (!paths.length) {
    // The lessons and the Playground have a layout of their own
    paths.push(...Object.values(routes).map((route) => route.path))
    paths.splice(0, Infinity, ...paths.filter((p) => !/^\/(learn|playground|notfound)/.test(p)))
}

const server = process.env.DOCS_URL
    ? undefined
    : await preview({ root, logLevel: 'error', preview: { port: 0 } })
const docsUrl =
    process.env.DOCS_URL?.replace(/\/$/, '') ??
    `http://localhost:${server.httpServer.address().port}`
const { origin } = new URL(docsUrl)
const browser = await chromium.launch(
    process.env.BROWSER_PATH ? { executablePath: process.env.BROWSER_PATH } : { channel: 'chrome' },
)

const problems = []
const queue = [...paths]
const checkPages = async () => {
    const page = await browser.newPage()
    // Data from other sites comes late or not at all. The Icon page stays empty when a style of
    // another site is missing, so those are empty instead.
    await page.route(
        (url) => url.origin !== origin,
        (route) =>
            route.request().resourceType() === 'stylesheet'
                ? route.fulfill({ contentType: 'text/css', body: '' })
                : route.abort(),
    )
    for (let next = queue.shift(); next; next = queue.shift()) {
        await page.setViewportSize({ width: WIDTHS[0], height: 900 })
        await page.goto(docsUrl + next)
        await page.waitForSelector('main :is(h1, h2, p)', { state: 'attached' }).catch(() => {
            throw new Error(`${next} stays empty`)
        })
        await page.evaluate(() => document.fonts.ready.then(() => {}))
        for (const width of WIDTHS) {
            await page.setViewportSize({ width, height: 900 })
            // Two frames: one for the new width, and one for what the page changes after it
            await page.evaluate(
                () =>
                    new Promise((resolve) => {
                        requestAnimationFrame(() =>
                            requestAnimationFrame(() => setTimeout(resolve, 50)),
                        )
                    }),
            )
            for (const problem of await page.evaluate(findCutOff)) {
                problems.push(`${next} at ${width} px: ${problem}`)
            }
        }
    }
}
try {
    await Promise.all(Array.from({ length: PARALLEL }, checkPages))
} finally {
    await browser.close()
    await server?.close()
}

if (problems.length) {
    console.error(problems.sort().join('\n'))
    console.error(`\n${problems.length} problems. See "Examples and small screens" in CLAUDE.md.`)
    process.exitCode = 1
} else {
    console.log(`Nothing is cut off on ${paths.length} pages at ${WIDTHS.join(', ')} px.`)
}
