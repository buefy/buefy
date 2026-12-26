import { createApp, h as createElement, inject } from 'vue'
import type { App, ComponentPublicInstance, InjectionKey } from 'vue'

import Modal from './Modal.vue'
import type { ModalProps } from './Modal.vue'

import type { ModalCancellableOption } from '../../utils/config'
import { copyAppContext, getComponentFromVNode } from '../../utils/helpers'
import { registerComponent, registerComponentProgrammatic } from '../../utils/plugins'
import { separateIds } from '../../utils/separateIds'
import { assertBrowser } from '../../utils/ssr'

export type ModalOpenParams = Omit<ModalProps, 'programmatic' | 'cancelCallback'> & {
    onCancel?: (method: ModalCancellableOption) => void
}

// Minimal definition of a programmatically opened modal.
//
// ESLint does not like `{}` as a type but allowed here to make them look
// similar to Vue's definition.
/* eslint-disable @typescript-eslint/no-empty-object-type */
type ModalProgrammaticInstance = ComponentPublicInstance<
    {}, // P
    {}, // B
    {}, // D
    {}, // C
    { close: () => void } // M
>
/* eslint-enable @typescript-eslint/no-empty-object-type */

class ModalProgrammatic {
    private app: App | undefined

    constructor(app?: App) {
        this.app = app // may be undefined in the testing environment
    }

    open(params: ModalOpenParams | string) {
        assertBrowser('modal.open()')
        if (typeof params === 'string') {
            params = {
                content: params,
            }
        }

        let slot: ModalOpenParams['content']
        if (Array.isArray(params.content)) {
            slot = params.content
        }
        const propsData = params
        const container = document.createElement('div')
        // Vue 3 requires a new app to mount another component
        const vueInstance = createApp({
            data() {
                return {
                    modalVNode: null,
                }
            },
            methods: {
                close() {
                    const modal = getComponentFromVNode(this.modalVNode)
                    if (modal) {
                        ;(modal as InstanceType<typeof Modal>).close()
                    }
                },
            },
            render() {
                this.modalVNode = createElement(
                    Modal,
                    {
                        // Not a copy made in `open()`: a reactive object updates the open modal
                        ...propsData,
                        // `slot` shows an array. The prop would hide it (#4698)
                        ...(Array.isArray(propsData.content) && { content: undefined }),
                        programmatic: true,
                        onAfterLeave: () => {
                            vueInstance.unmount()
                        },
                        // intentionally overrides propsData.onCancel
                        // to prevent propsData.onCancel from receiving a "cancel" event
                        onCancel: () => {},
                        cancelCallback: (method) => {
                            if (propsData.onCancel != null) {
                                propsData.onCancel(method)
                            }
                        },
                    },
                    slot ? { default: () => slot } : undefined,
                )
                return this.modalVNode
            },
        })
        if (this.app) {
            copyAppContext(this.app, vueInstance)
        } else {
            separateIds(vueInstance)
        }
        return vueInstance.mount(container) as ModalProgrammaticInstance
    }
}

const modalInjectionKey = Symbol('Buefy Modal') as InjectionKey<ModalProgrammatic>

export function useModal() {
    return inject(modalInjectionKey)!
}

const Plugin = {
    install(Vue: App) {
        registerComponent(Vue, Modal)
        registerComponentProgrammatic(Vue, 'modal', new ModalProgrammatic(Vue), modalInjectionKey)
    },
}

export default Plugin

export { ModalProgrammatic, Modal as BModal }
