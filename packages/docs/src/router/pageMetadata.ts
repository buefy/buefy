import { stripHtmlTags } from '../utils'
import { isComponentPage } from '../data/routes'
import type { Route } from '../data/routes'

export const SITE_URL = 'https://buefy.org'

export interface HeadTag {
    /** Name of the element, such as `meta`. */
    element: 'meta' | 'link'
    /** The attribute that identifies the element, and its value. */
    key: [name: string, value: string]
    /** The attribute to set. */
    attribute: 'content' | 'href'
    value: string
}

type PageRoute = Pick<Route, 'path' | 'title' | 'pageTitle' | 'subtitle' | 'githubPath' | 'noindex'>

/** Title of the browser tab and in search results. Says what a page is about without the menu. */
export function pageTitle({ path, title, pageTitle, githubPath }: PageRoute): string {
    if (path === '/') return title
    const name = isComponentPage({ githubPath }) ? `${title} - Vue 3 component` : title
    return `${pageTitle ?? name} | Buefy`
}

export function pageUrl({ path }: Pick<Route, 'path'>): string {
    return `${SITE_URL}${path}`
}

/**
 * The tags in `<head>` that differ between pages. The build writes them into
 * each page's HTML, and the router updates them when the page changes.
 */
export function pageHeadTags(route: PageRoute): HeadTag[] {
    const title = pageTitle(route)
    const url = pageUrl(route)
    const description = stripHtmlTags(route.subtitle)
    const meta = (name: 'name' | 'property', key: string, value: string): HeadTag => ({
        element: 'meta',
        key: [name, key],
        attribute: 'content',
        value,
    })
    return [
        meta('name', 'twitter:title', title),
        meta('property', 'og:title', title),
        meta('name', 'description', description),
        meta('name', 'robots', route.noindex ? 'noindex' : 'all'),
        meta('property', 'og:description', description),
        meta('name', 'twitter:description', description),
        meta('property', 'og:url', url),
        { element: 'link', key: ['rel', 'canonical'], attribute: 'href', value: url },
    ]
}
