import type { App } from 'vue'
import { START_LOCATION } from 'vue-router'
import type { NavigationHookAfter, RouteLocationNormalized } from 'vue-router'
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
