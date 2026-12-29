import * as fs from 'node:fs'
import * as path from 'node:path'
import type { Plugin } from 'vite'

import routes from '../data/routes'
import type { Route } from '../data/routes'
import { pageHeadTags, pageTitle, pageUrl } from './pageMetadata'
import { filesOf, preloadTags, readPageModules } from './preload'

const escapeHtml = (text: string) =>
    text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Replaces the one match of `pattern`, and fails the build if there isn't exactly one. */
function replaceOnce(html: string, pattern: RegExp, replacer: (match: string) => string) {
    const count = html.match(new RegExp(pattern, 'g'))?.length ?? 0
    if (count !== 1) throw new Error(`Expected one match of ${pattern} in index.html, got ${count}`)
    return html.replace(pattern, replacer)
}

/** Returns the built `index.html` with the title and head tags of one page. */
export function renderPage(html: string, route: Route): string {
    html = replaceOnce(
        html,
        /<title>[^<]*<\/title>/,
        () => `<title>${escapeHtml(pageTitle(route))}</title>`,
    )
    for (const { element, key, attribute, value } of pageHeadTags(route)) {
        html = replaceOnce(
            html,
            new RegExp(`<${element}\\s[^>]*?\\b${key[0]}="${key[1]}"[^>]*>`),
            (tag) =>
                replaceOnce(
                    tag,
                    new RegExp(`\\b${attribute}="[^"]*"`),
                    () => `${attribute}="${escapeHtml(value)}"`,
                ),
        )
    }
    return html
}

export function renderSitemap(pages: Route[]): string {
    const urls = pages
        .filter(({ noindex }) => !noindex)
        .map((page) => `    <url><loc>${escapeHtml(pageUrl(page))}</loc></url>`)
    return [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...urls,
        '</urlset>',
        '',
    ].join('\n')
}

/**
 * Writes an HTML file for every page, with its own title, description and
 * canonical link, plus `404.html` and `sitemap.xml`. Without it, every URL
 * returns the head of the home page until the JavaScript runs.
 *
 * Each file also names the scripts of its page, see {@link preloadTags}.
 */
export function pagesPlugin(): Plugin {
    let base = '/'
    let root = ''
    return {
        name: 'pages',
        apply: 'build',
        enforce: 'post',
        configResolved(config) {
            base = config.base
            root = config.root
        },
        generateBundle(_, bundle) {
            const index = bundle['index.html']
            if (index?.type !== 'asset') throw new Error('The build has no index.html')
            const html = String(index.source)

            const { notfound, ...pages } = routes
            const modules = readPageModules(
                fs.readFileSync(path.join(root, 'src/router/index.ts'), 'utf8'),
                Object.keys(pages),
            )
            const render = (page: Route, files: string[]) =>
                renderPage(html, page).replace(
                    '</head>',
                    () => `  ${preloadTags(filesOf(files, bundle), base)}\n    </head>`,
                )
            for (const [key, page] of Object.entries(pages)) {
                if (page.path === '/') {
                    index.source = render(page, modules[key])
                    continue
                }
                // `table.html` and not `table/index.html`, which Netlify would
                // redirect to an address with a trailing slash
                this.emitFile({
                    type: 'asset',
                    fileName: `${page.path.slice(1)}.html`,
                    source: render(page, modules[key]),
                })
            }
            // Netlify serves this file, with status 404, for addresses that don't exist
            this.emitFile({
                type: 'asset',
                fileName: '404.html',
                source: renderPage(html, notfound),
            })
            this.emitFile({
                type: 'asset',
                fileName: 'sitemap.xml',
                source: renderSitemap(Object.values(pages)),
            })
        },
    }
}
