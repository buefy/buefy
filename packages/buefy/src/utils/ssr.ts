import { ref } from 'vue'
import type { ComponentInternalInstance, Ref } from 'vue'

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

/** Only has components that took over HTML of the server. */
const takeovers = new WeakMap<ComponentInternalInstance, Ref<boolean>>()

/**
 * Lets a component render the same as the server first, and what only the browser knows after that.
 *
 * @remarks
 * Vue doesn't correct classes and attributes that differ from the HTML of the server, so they
 * would stay wrong. Call this in `beforeMount()` and {@link endTakeover} in `mounted()`, and check
 * {@link isLikeServer} while rendering. Costs nothing if the server didn't render the component.
 */
export function startTakeover(vm: { $: ComponentInternalInstance }) {
    if (isHydrating(vm)) takeovers.set(vm.$, ref(true))
}

/** Renders the component again, if it checked {@link isLikeServer}. */
export function endTakeover(vm: { $: ComponentInternalInstance }) {
    const takeover = takeovers.get(vm.$)
    if (takeover) takeover.value = false
}

/**
 * Whether to render what a server would: on a server, and until the browser took over its HTML.
 *
 * @remarks
 * Reactive, so check it last in a condition. A component that didn't need it isn't rendered again.
 */
export function isLikeServer(vm: { $: ComponentInternalInstance }): boolean {
    return isSSR || !!takeovers.get(vm.$)?.value
}

/**
 * Writes a part of a formatted time like browsers do.
 *
 * @remarks
 * Some versions of Node.js, such as 24, put a narrow no-break space before and in AM and PM.
 * Browsers use a normal space, so Vue would find another text. Changes nothing in a browser.
 */
export function withBrowserSpaces(text: string): string {
    return isSSR ? text.replace(/\u202f/g, ' ') : text
}
