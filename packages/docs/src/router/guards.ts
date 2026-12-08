import type { App } from 'vue'
import type { NavigationHookAfter } from 'vue-router'
import { stripHtmlTags } from '@/utils'

export const afterEachGlobal = (vueApp: App, to: Parameters<NavigationHookAfter>[0]) => {
    const title = to.meta.path === '/' ? to.meta.title : `${to.meta.title} | Buefy`
    const url = `https://buefy.org${to.meta.path}`
    const description = stripHtmlTags(to.meta.subtitle)
    const updates = [
        { tag: 'meta[name="twitter:title"]', value: title },
        { tag: 'meta[property="og:title"]', value: title },
        { tag: 'meta[name="description"]', value: description },
        { tag: 'meta[property="og:description"]', value: description },
        { tag: 'meta[name="twitter:description"]', value: description },
        { tag: 'link[rel="canonical"]', attr: 'href', value: url },
        { tag: 'meta[property="og:url"]', value: url }
    ]

    window.document.documentElement.scrollTop = 0
    window.document.title = title

    updates.forEach((item) => {
        if (!item.value) return
        document.querySelector(item.tag)!
            .setAttribute(item.attr || 'content', item.value)
    })

    vueApp.config.globalProperties.$eventHub.emit('navigate', to.meta)
}
