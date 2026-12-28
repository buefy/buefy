import { getCurrentInstance, registerRuntimeCompiler } from 'vue'
import type { Component } from 'vue'
// The build of Vue with the compiler, which only pages that import this file load
import { compile } from 'vue/dist/vue.esm-bundler.js'

registerRuntimeCompiler(compile)

/**
 * Call it in the `setup()` of a page whose examples have a `template` option with text, which
 * the browser compiles.
 *
 * @param components - What these templates use. They find only global components.
 */
export function useRuntimeTemplates(components: Component[]) {
    const { app } = getCurrentInstance()!.appContext
    for (const component of components) {
        if (!app.component(component.name!)) app.component(component.name!, component)
    }
}
