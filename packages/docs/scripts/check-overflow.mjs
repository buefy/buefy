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
 * hides what is outside. Inside a parent that scrolls, people can scroll to it, so from there on
 * that parent has to fit instead.
 */
function findCutOff() {
    const found = new Set()
    const describe = (element) => {
        const example = element.closest('.example-section')?.querySelector('.title')?.textContent
        const name = [element.localName, ...element.classList].slice(0, 3).join('.')
        return `${name}${example === undefined ? '' : ` in the example "${example.trim()}"`}`
    }

    for (const element of document.querySelectorAll('.docs-main *, .home *')) {
        let box = element.getBoundingClientRect()
        const isContent = element.matches(
            'a, button, input, select, textarea, img, td, th, code, .icon',
        )
        const hasText = [...element.childNodes].some((n) => n.nodeType === 3 && n.data.trim())
        if (!(isContent || hasText) || box.width < 2 || box.height < 2) continue
        if (element.closest('.codeview, .carousel, .rate .is-half')) continue // these hide parts on purpose
        if (!element.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue

        let subject = element
        let left = -Infinity
        let right = Infinity
        const compare = () => {
            const pixels = Math.round(Math.max(left - box.left, box.right - right))
            if (pixels > 2) found.add(`${describe(subject)} is cut off by ${pixels} px`)
        }
        const continueWith = (parent, area) => {
            subject = parent
            box = area
            left = -Infinity
            right = Infinity
        }
        for (let parent = element.parentElement; parent; parent = parent.parentElement) {
            if (parent === document.body) break
            const { direction, overflowX, textOverflow } = getComputedStyle(parent)
            const area = parent.getBoundingClientRect()
            if (overflowX === 'auto' || overflowX === 'scroll') {
                // Nobody can scroll to what is before the start
                if (direction === 'rtl') right = Math.min(right, area.right - parent.scrollLeft)
                else left = Math.max(left, area.left - parent.scrollLeft)
                compare()
                continueWith(parent, area)
            } else if (textOverflow === 'ellipsis') {
                continueWith(parent, area) // shortened on purpose
            } else if (overflowX !== 'visible' || parent.matches('.example-stage')) {
                // The code is next to an example, on top of what is outside
                left = Math.max(left, area.left)
                right = Math.min(right, area.right)
            }
        }
        left = Math.max(left, 0)
        right = Math.min(right, document.documentElement.clientWidth)
        compare()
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
const known = Object.values(routes).map((route) => route.path)
const chosen = process.argv.slice(2)
const unknown = chosen.filter((chosenPath) => !known.includes(chosenPath))
if (unknown.length) {
    // The page for unknown paths would pass
    console.error(`Not in routes.json: ${unknown.join(', ')}`)
    process.exit(1)
}
// The lessons and the Playground have a layout of their own
const paths = chosen.length
    ? chosen
    : known.filter((p) => !/^\/(learn|playground|notfound)/.test(p))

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
        // Long pages build their examples one after another, and all of them at once for paper
        await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')))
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
