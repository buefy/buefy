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
