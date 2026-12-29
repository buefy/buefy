import { createApp, h as createElement, inject } from 'vue'
import type { App, ComponentPublicInstance, InjectionKey } from 'vue'

import Dialog from './Dialog.vue'
import type { DialogProps } from './Dialog.vue'

import { getConfig } from '../../utils/appConfig'
import type { ModalCancellableOption } from '../../utils/config'
import { copyAppContext, getComponentFromVNode } from '../../utils/helpers'
import { registerComponent, registerComponentProgrammatic } from '../../utils/plugins'
import { separateIds } from '../../utils/separateIds'
import { assertBrowser } from '../../utils/ssr'

type DialogInstance = InstanceType<typeof Dialog>

export type DialogOpenParams = Omit<
    DialogProps,
    'programmatic' | 'cancelCallback' | 'confirmCallback'
> & {
    onConfirm?: (value: string, dialog: DialogInstance) => void
    onCancel?: (method: ModalCancellableOption) => void
}

// Minimal definition of a programmatically opened dialog.
//
// ESLint does not like `{}` as a type but allowed here to make them look
// similar to Vue's definition.
/* eslint-disable @typescript-eslint/no-empty-object-type */
type DialogProgrammaticInstance = ComponentPublicInstance<
    {}, // P
    {}, // B
    {}, // D
    {}, // C
    { close: () => void } // M
>

function open(call: string, propsData: DialogProps, app?: App) {
    let slot: DialogProps['message']
    if (Array.isArray(propsData.message)) {
        slot = propsData.message
    }
    function createDialog(
        onConfirm?: (value: string) => void,
        onCancel?: (method: ModalCancellableOption) => void,
    ) {
        // In here, and not at the top of `open()`: with `defaultProgrammaticPromise` it has to
        // reject the promise. A page that handles the rejection still renders.
        assertBrowser(call)
        const container = document.createElement('div')
        // close and unmount only once, whoever closes it first (#4704)
        let closed = false
        let unmounted = false
        let fallback: ReturnType<typeof setTimeout> | undefined
        const unmount = () => {
            if (unmounted) return
            unmounted = true
            clearTimeout(fallback)
            vueInstance.unmount()
        }
        // Vue 3 requires a new app to mount another component
        const vueInstance = createApp({
            data() {
                return {
                    dialogVNode: null,
                }
            },
            methods: {
                close() {
                    if (closed) return
                    const dialog = getComponentFromVNode(this.dialogVNode)
                    if (dialog) {
                        ;(dialog as DialogInstance).close()
                    }
                },
                startLoading() {
                    const dialog = getComponentFromVNode(this.dialogVNode)
                    if (dialog) {
                        ;(dialog as DialogInstance).startLoading()
                    }
                },
                cancelLoading() {
                    const dialog = getComponentFromVNode(this.dialogVNode)
                    if (dialog) {
                        ;(dialog as DialogInstance).cancelLoading()
                    }
                },
            },
            render() {
                this.dialogVNode = createElement(
                    Dialog,
                    {
                        // Not a copy made in `open()`: a reactive object updates the open dialog.
                        // An array in `message` does nothing here, because `slot` wins (#4698)
                        ...propsData,
                        // `false` would keep it closed, and nothing could open it
                        modelValue: propsData.modelValue || undefined,
                        // intentionally overrides propsData.onConfirm
                        // to prevent propsData.onConfirm from receiving a "confirm" event
                        onConfirm: (value: string) => {
                            if (onConfirm != null) {
                                onConfirm(value)
                            }
                        },
                        // intentionally override propsData.onCancel
                        // to prevent propsData.onCancel from receiving a "cancel" event
                        onCancel: (method: ModalCancellableOption) => {
                            if (onCancel != null) {
                                onCancel(method)
                            }
                        },
                        // Dialog emits "close" on every close path (confirm, alert OK,
                        // cancel and close()); unmount once its leave transition is
                        // done, so "after-leave" still reaches the caller (#4398)
                        onClose: () => {
                            if (closed) return
                            closed = true
                            const dialog = getComponentFromVNode(this.dialogVNode)
                            // Never rendered (closed right after opening): no leave
                            // transition runs, so there is no after-leave to wait for.
                            // Otherwise this is only a safety net.
                            const rendered = dialog?.$el instanceof Element
                            fallback = setTimeout(unmount, rendered ? 1000 : 150)
                        },
                        // emit() looks this key up first, so it also calls a caller's
                        // onAfterLeave, which it would otherwise shadow
                        'onAfter-leave': () => {
                            const userHandler =
                                propsData['onAfter-leave'] ??
                                (propsData as { onAfterLeave?: () => void }).onAfterLeave
                            userHandler?.()
                            unmount()
                        },
                        confirmCallback: (value: string, dialog: DialogInstance) => {
                            if (propsData.onConfirm != null) {
                                propsData.onConfirm(value, dialog)
                            }
                        },
                        cancelCallback: (method: ModalCancellableOption) => {
                            if (propsData.onCancel != null) {
                                propsData.onCancel(method)
                            }
                        },
                    },
                    slot ? { default: () => slot } : undefined,
                )
                return this.dialogVNode
            },
        })
        if (app) {
            copyAppContext(app, vueInstance)
        } else {
            separateIds(vueInstance)
        }
        return vueInstance.mount(container) as DialogProgrammaticInstance
    }
    if (!getConfig(app).defaultProgrammaticPromise) {
        return createDialog()
    } else {
        return new Promise((resolve) => {
            const dialog = createDialog(
                (event) => resolve({ result: event || true, dialog }),
                () => resolve({ result: false, dialog }),
            )
        })
    }
}

class DialogProgrammatic {
    private app: App | undefined

    constructor(app?: App) {
        this.app = app // may be undefined in the testing environment
    }

    alert(params: string | DialogOpenParams) {
        let newParams: DialogOpenParams
        if (typeof params === 'string') {
            newParams = {
                message: params,
            }
        } else {
            newParams = params
        }
        newParams = {
            canCancel: false,
            ...newParams,
        }
        return open('dialog.alert()', newParams, this.app)
    }

    confirm(params: DialogOpenParams) {
        return open('dialog.confirm()', params, this.app)
    }

    prompt(params: DialogOpenParams) {
        return open('dialog.prompt()', { hasInput: true, ...params }, this.app)
    }
}

const dialogInjectionKey = Symbol('Buefy Dialog') as InjectionKey<DialogProgrammatic>

export function useDialog() {
    return inject(dialogInjectionKey)!
}

const Plugin = {
    install(Vue: App) {
        registerComponent(Vue, Dialog)
        registerComponentProgrammatic(
            Vue,
            'dialog',
            new DialogProgrammatic(Vue),
            dialogInjectionKey,
        )
    },
}

export default Plugin

export { DialogProgrammatic, Dialog as BDialog }
