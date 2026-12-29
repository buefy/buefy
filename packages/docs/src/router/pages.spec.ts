import { readFileSync } from 'node:fs'
import { createApp } from 'vue'
import { describe, expect, it } from 'vitest'

import { createDocsRouter } from '.'
import routes from '@/data/routes'
import { pageTitle } from './pageMetadata'
import { renderPage, renderSitemap } from './pagesPlugin'

const html = readFileSync('index.html', 'utf-8')
const parse = (source: string) => new DOMParser().parseFromString(source, 'text/html')

describe('pages', () => {
    it('has metadata for every route, and a route for all metadata', () => {
        // pages without metadata would get no HTML file, and return 404
        const router = createDocsRouter(createApp({}))
        const paths = router
            .getRoutes()
            .filter(({ name, redirect }) => name && !redirect && name !== 'notfound')
            .map(({ path }) => path)
        const pages = Object.values(routes).filter(({ path }) => path !== '/notfound')

        expect(paths.sort()).toEqual(pages.map(({ path }) => path).sort())
    })

    it.each(Object.values(routes))('renders the head of $path', (route) => {
        const { head, title } = parse(renderPage(html, route))
        const url = `https://buefy.org${route.path}`

        expect(title).toBe(pageTitle(route))
        expect(head.querySelector('link[rel="canonical"]')!.getAttribute('href')).toBe(url)
        expect(head.querySelector('meta[property="og:url"]')!.getAttribute('content')).toBe(url)
        expect(head.querySelector('meta[property="og:title"]')!.getAttribute('content')).toBe(title)
        expect(head.querySelector('meta[name="description"]')!.getAttribute('content')).not.toMatch(
            /<|^$/,
        )
    })

    it('has titles that say what a page is, and differ', () => {
        expect(pageTitle(routes['documentation/table'])).toBe('Table - Vue 3 component | Buefy')
        expect(pageTitle(routes['documentation/start'])).toBe('Install Buefy | Buefy')
        expect(pageTitle(routes['documentation/typography'])).toBe('Typography | Buefy')
        expect(pageTitle(routes['/'])).toBe(routes['/'].title)

        const titles = Object.values(routes).map(pageTitle)
        expect(new Set(titles).size).toBe(titles.length)
    })

    it('escapes metadata', () => {
        const route = { path: '/x', title: 'A "b" & <c>', subtitle: 'Costs $& "more" & less' }
        const { head, title } = parse(renderPage(html, route))

        expect(title).toBe('A "b" & <c> | Buefy')
        expect(head.querySelector('meta[name="description"]')!.getAttribute('content')).toBe(
            'Costs $& "more" & less',
        )
    })

    it('fails when index.html lacks a tag', () => {
        expect(() => renderPage('<title>Buefy</title>', routes['/'])).toThrow('Expected one match')
    })

    it('keeps the certificate out of search engines', () => {
        const robotsOf = (key: string) =>
            parse(renderPage(html, routes[key]))
                .querySelector('meta[name="robots"]')!
                .getAttribute('content')
        expect(robotsOf('learn/certificate')).toBe('noindex')
        expect(robotsOf('learn')).toBe('all')
        expect(renderSitemap([routes['learn/certificate']])).not.toContain('<loc>')
    })

    it('lists pages in the sitemap', () => {
        expect(renderSitemap([routes['documentation/table']])).toContain(
            '<url><loc>https://buefy.org/documentation/table</loc></url>',
        )
    })
})
