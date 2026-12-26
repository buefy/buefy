import { readFileSync } from 'node:fs'
import { createApp } from 'vue'
import { describe, expect, it } from 'vitest'

import { createDocsRouter } from '.'
import routes from '@/data/routes'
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
        const expected = route.path === '/' ? route.title : `${route.title} | Buefy`

        expect(title).toBe(expected)
        expect(head.querySelector('link[rel="canonical"]')!.getAttribute('href')).toBe(url)
        expect(head.querySelector('meta[property="og:url"]')!.getAttribute('content')).toBe(url)
        expect(head.querySelector('meta[property="og:title"]')!.getAttribute('content')).toBe(
            expected,
        )
        expect(head.querySelector('meta[name="description"]')!.getAttribute('content')).not.toMatch(
            /<|^$/,
        )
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

    it('lists pages in the sitemap', () => {
        expect(renderSitemap([routes['documentation/table']])).toContain(
            '<url><loc>https://buefy.org/documentation/table</loc></url>',
        )
    })
})
