import type { App } from 'vue'
import type { NavigationHookAfter } from 'vue-router'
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
