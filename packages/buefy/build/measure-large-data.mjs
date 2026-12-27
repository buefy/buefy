// Measures BTable and BTree with many rows and nodes, in a production build and a real browser.
//
// Run it by hand before and after a change: `npm run measure` in packages/buefy. It takes about
// two minutes and uses the installed Chrome, or the Chromium in BROWSER_PATH. Not a test: times
// depend on the computer. The number of rows or nodes that rendered doesn't.
//
// `npm run measure -- table` leaves out the trees, and `-- tree` the tables.
import { fileURLToPath } from 'node:url'

import vue from '@vitejs/plugin-vue'
import { chromium } from 'playwright'
import { build } from 'vite'

const only = process.argv[2]
const cases = [
    { title: 'Table, simple columns', kind: 'simple', sizes: [100, 1000, 5000] },
    { title: 'Table, a component in a column', kind: 'component', sizes: [100, 1000, 5000] },
    { title: 'Table, columns made with v-for', kind: 'loop', sizes: [1000] },
    { title: 'Tree', kind: 'tree', sizes: [100, 1000, 3000] },
].filter(({ kind }) => !only || (kind === 'tree') === (only === 'tree'))

// the big ones take most of the time
const runsFor = (size) => (size > 1000 ? 3 : 5)

const path = (url) => fileURLToPath(new URL(url, import.meta.url))

async function bundle() {
    const [{ output }] = await build({
        configFile: false,
        logLevel: 'error',
        root: path('..'),
        mode: 'production',
        plugins: [vue()],
        define: { 'process.env.NODE_ENV': '"production"' },
        css: {
            preprocessorOptions: {
                scss: {
                    loadPaths: [path('../../../node_modules')],
                    quietDeps: true,
                    silenceDeprecations: ['if-function'],
                },
            },
        },
        build: {
            write: false,
            target: 'esnext',
            lib: {
                entry: path('../test-browser/large-data/measure.ts'),
                formats: ['iife'],
                name: 'measureLargeData',
            },
        },
    })
    return {
        script: output.find(({ type }) => type === 'chunk').code,
        style: output.find(({ fileName }) => fileName.endsWith('.css')).source,
    }
}

const median = (numbers) => {
    const sorted = [...numbers].sort((a, b) => a - b)
    return sorted[Math.floor(sorted.length / 2)]
}

const { script, style } = await bundle()
const executablePath = process.env.BROWSER_PATH
const browser = await chromium.launch(executablePath ? { executablePath } : { channel: 'chrome' })
try {
    // each case has its own page, so that no case slows down the next one
    const measure = async (kind, size, runs, isCounting) => {
        const page = await browser.newPage({ viewport: { width: 1200, height: 800 } })
        await page.setContent('<!doctype html><html><body></body></html>')
        await page.addStyleTag({ content: style })
        await page.addScriptTag({ content: script })
        const results = []
        // the first run is slower, because the browser hasn't compiled the code yet
        if (!isCounting) await page.evaluate(() => window.measure('simple', 100, false))
        for (let i = 0; i < runs; i++) {
            results.push(
                await page.evaluate((args) => window.measure(...args), [kind, size, isCounting]),
            )
        }
        await page.close()
        return results
    }

    for (const { title, kind, sizes } of cases) {
        const columns = []
        for (const size of sizes) {
            const [counts] = await measure(kind, size, 1, true)
            const runs = await measure(kind, size, runsFor(size), false)
            columns.push(
                counts.map(({ name, count }, i) => ({
                    name,
                    text: `${median(runs.map((run) => run[i].time)).toFixed(1)} ms, ${count}`,
                })),
            )
        }
        console.log(`\n### ${title}\n`)
        const unit = kind === 'tree' ? 'nodes' : 'rows'
        console.log(`| Time, ${unit} rendered | ${sizes.map((s) => `${s} ${unit}`).join(' | ')} |`)
        console.log(`|---|${sizes.map(() => '---|').join('')}`)
        columns[0].forEach(({ name }, i) => {
            console.log(`| ${name} | ${columns.map((column) => column[i].text).join(' | ')} |`)
        })
    }
} finally {
    await browser.close()
}
