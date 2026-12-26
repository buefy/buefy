import { createApp, h as createElement, inject } from 'vue'
import type { App, ComponentPublicInstance, VNode, InjectionKey } from 'vue'

import Toast from './Toast.vue'
import type { ToastProps } from './Toast.vue'

import { getConfig } from '../../utils/appConfig'
import { copyAppContext, getComponentFromVNode } from '../../utils/helpers'
import { registerComponentProgrammatic } from '../../utils/plugins'
import { separateIds } from '../../utils/separateIds'
import { assertBrowser } from '../../utils/ssr'

export type ToastOpenParams = Omit<ToastProps, 'message'> & {
    // programmatically opened toast can have VNode(s) as the message
    message?: string | VNode | (string | VNode)[]
    onClose?: () => void
}

// Minimal definition of a programmatically opened toast.
//
// ESLint does not like `{}` as a type but allowed here to make them look
// similar to Vue's definition.
/* eslint-disable @typescript-eslint/no-empty-object-type */
type ToastProgrammaticInstance = ComponentPublicInstance<
    {}, // P
    {}, // B
    {}, // D
    {}, // C
    { close: () => void } // M
>
/* eslint-enable @typescript-eslint/no-empty-object-type */

class ToastProgrammatic {
    private app: App | undefined

    constructor(app?: App) {
        this.app = app // may be undefined in the testing environment
    }

    open(params: string | ToastOpenParams) {
        assertBrowser('toast.open()')
        if (typeof params === 'string') {
            params = {
                message: params,
            }
        }

        let slot: ToastOpenParams['message']
        let { message, ...restParams } = params
        if (typeof message !== 'string') {
            slot = message
            message = undefined
        }
        const propsData: ToastProps = {
            position: getConfig(this.app).defaultToastPosition || 'is-top',
            message,
            ...restParams,
        }
        const container = document.createElement('div')
        // it closes only once, whoever closes it first (#4704)
        let closed = false
        // Vue 3 requires a new app to mount another component
        const vueInstance = createApp({
            data() {
                return {
                    toastVNode: null,
                }
            },
            methods: {
                close() {
                    if (closed) return
                    const toast = getComponentFromVNode(this.toastVNode)
                    if (toast) {
                        ;(toast as InstanceType<typeof Toast>).close()
                    }
                },
            },
            render() {
                this.toastVNode = createElement(
                    Toast,
                    {
                        ...propsData,
                        // On Vue 3, $destroy is no longer available.
                        // A toast has to be unmounted manually.
                        onClose: () => {
                            if (closed) return
                            closed = true
                            if (typeof propsData.onClose === 'function') {
                                propsData.onClose()
                            }
                            // timeout for the animation complete
                            // before unmounting
                            setTimeout(() => {
                                vueInstance.unmount()
                            }, 150)
                        },
                    },
                    slot != null ? { default: () => slot } : undefined,
                )
                // we are interested in `toastVNode.component` but
                // at this point `toastVNode.component` should be null
                return this.toastVNode
            },
        })
        if (this.app) {
            copyAppContext(this.app, vueInstance)
        } else {
            // give the standalone app an empty $buefy global, as code running in it
            // may expect the property to exist
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            vueInstance.config.globalProperties.$buefy = {} as any
            separateIds(vueInstance)
        }
        return vueInstance.mount(container) as ToastProgrammaticInstance
    }
}

const toastInjectionKey = Symbol('Buefy Toast') as InjectionKey<ToastProgrammatic>

export function useToast() {
    return inject(toastInjectionKey)!
}

const Plugin = {
    install(Vue: App) {
        registerComponentProgrammatic(Vue, 'toast', new ToastProgrammatic(Vue), toastInjectionKey)
    },
}

export default Plugin

export { ToastProgrammatic, Toast as BToast }
