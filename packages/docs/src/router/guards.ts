import type { App } from 'vue'
import { nextTick } from 'vue'
import { START_LOCATION } from 'vue-router'
import type { NavigationHookAfter, RouteLocationNormalized } from 'vue-router'
import { isApiRow } from '@/utils/apiRows'
import { focusPageTitle } from '@/utils/focus'
import { pageHeadTags, pageTitle } from './pageMetadata'

export const afterEachGlobal = (vueApp: App, to: Parameters<NavigationHookAfter>[0]) => {
    window.document.documentElement.scrollTop = 0
    window.document.title = pageTitle(to.meta)

    pageHeadTags(to.meta).forEach(({ element, key: [name, key], attribute, value }) => {
        if (!value) return
        document.querySelector(`${element}[${name}="${key}"]`)!.setAttribute(attribute, value)
    })

    vueApp.config.globalProperties.$eventHub.emit('navigate', to.meta)
}

let isFirst = true
/** Whether the page was opened with the site, and not by a link in it. */
export const isFirstPage = () => isFirst

/**
 * Puts the focus on the title of a page that was opened by a link, or on the heading that the
 * link leads to. A screen reader then reads it. Otherwise the focus stays on the link in the menu,
 * or is lost with the old page.
 */
export const focusTitle: NavigationHookAfter = async (to, from, failure) => {
    if (failure) return
    isFirst = from === START_LOCATION
    // A lesson does it when it has loaded, because its first title is replaced then
    const staysHere = isFirst || to.path === from.path || to.meta.focusesTitle
    // One of up to 100 rows, so somebody who can't see it has to be there too
    if (staysHere && !isApiRow(to.hash)) return
    const link = document.activeElement
    await nextTick()
    const main = document.getElementById('main-content')
    const focused = document.activeElement
    // The page has put the focus somewhere itself. The link can also be in here, and still there.
    if (!main || (focused !== link && main.contains(focused))) return
    focusPageTitle(to.hash)
}

/**
 * Opens the page with a full page load when it can't be shown.
 *
 * Every deployment renames the files of the pages. A tab that was opened before it asks for
 * files that no longer exist, so its links would do nothing.
 */
export const onErrorGlobal = (
    error: unknown,
    to: RouteLocationNormalized,
    from: RouteLocationNormalized,
) => {
    // the router doesn't log errors that have a handler
    console.error(error)
    // the page was just loaded, so loading it again wouldn't help and could go on forever
    if (from === START_LOCATION) return
    window.location.assign(import.meta.env.BASE_URL.replace(/\/$/, '') + to.fullPath)
}
