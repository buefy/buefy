import type { ComponentInternalInstance } from 'vue'

// Polyfills for SSR

export const isSSR = typeof window === 'undefined'

export const HTMLElement = isSSR ? Object : window.HTMLElement
export const File = isSSR ? Object : window.File

/*
 * Whether a component is about to take over HTML that the server rendered.
 * Only valid in `beforeMount()`. Vue decides it the same way: it sets the
 * vnode's element before mounting only when hydrating.
 */
export function isHydrating(vm: { $: ComponentInternalInstance }): boolean {
    return vm.$.vnode.el != null
}

/**
 * Says what to do when an app opens a component from code on a server, where it can't work.
 *
 * @remarks
 * Call it before anything that needs the page. It looks for `document`, not `window`, because
 * that is what opening needs first: an app that defines its own `document` keeps working.
 *
 * @param call - What the app called, such as `toast.open()`
 *
 * @throws If there is no `document` (#4647)
 */
export function assertBrowser(call: string): void {
    if (typeof document !== 'undefined') return
    throw new Error(
        `Buefy: ${call} only works in a browser, not on a server. ` +
            'Call it in the browser, for example in onMounted() or in an event handler.',
    )
}
