import { createApp, h as createElement, inject } from 'vue'
import type { App, ComponentPublicInstance, VNode, InjectionKey } from 'vue'

import Notification from './Notification.vue'
import type { NotificationProps } from './Notification.vue'
import NotificationNotice from './NotificationNotice.vue'
import type { NotificationNoticeProps } from './NotificationNotice.vue'

import { getConfig } from '../../utils/appConfig'
import { copyAppContext, getComponentFromVNode } from '../../utils/helpers'
import { registerComponent, registerComponentProgrammatic } from '../../utils/plugins'
import { separateIds } from '../../utils/separateIds'
import { assertBrowser } from '../../utils/ssr'

export type NotificationOpenParams = Omit<NotificationNoticeProps, 'message'> &
    Omit<NotificationProps, 'duration' | 'message' | 'modelValue' | 'position' | 'type'> & {
        message?: string | VNode | (string | VNode)[]
        onClose?: () => void
    }

// Minimal definition of a programmatically opened notification.
//
// ESLint does not like `{}` as a type but allowed here to make them look
// similar to Vue's definition.
/* eslint-disable @typescript-eslint/no-empty-object-type */
type NotificationProgrammaticInstance = ComponentPublicInstance<
    {}, // P
    {}, // B
    {}, // D
    {}, // C
    { close: () => void } // M
>

class NotificationProgrammatic {
    private app: App | undefined

    constructor(app?: App) {
        this.app = app // may be undefined in the testing environment
    }

    open(params: NotificationOpenParams | string) {
        assertBrowser('notification.open()')
        if (typeof params === 'string') {
            params = {
                message: params,
            }
        }

        let slot: NotificationOpenParams['message']
        let { message, ...restParams } = params
        if (typeof message !== 'string') {
            slot = message
            message = undefined
        }
        const propsData = {
            position: getConfig(this.app).defaultNotificationPosition || 'is-top-right',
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
                    noticeVNode: null,
                }
            },
            methods: {
                close() {
                    if (closed) return
                    const notice = getComponentFromVNode(this.noticeVNode)
                    if (notice) {
                        ;(notice as InstanceType<typeof NotificationNotice>).close()
                    }
                },
            },
            render() {
                this.noticeVNode = createElement(
                    NotificationNotice,
                    {
                        ...propsData,
                        onClose: () => {
                            if (closed) return
                            closed = true
                            if (propsData.onClose != null) {
                                propsData.onClose()
                            }
                            // waits for a while in favor of animation
                            setTimeout(() => {
                                vueInstance.unmount()
                            }, 150)
                        },
                    },
                    slot != null ? { default: () => slot } : undefined,
                )
                return this.noticeVNode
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
        return vueInstance.mount(container) as NotificationProgrammaticInstance
    }
}

const notificationInjectionKey = Symbol(
    'Buefy Notification',
) as InjectionKey<NotificationProgrammatic>

export function useNotification() {
    return inject(notificationInjectionKey)!
}

const Plugin = {
    install(Vue: App) {
        registerComponent(Vue, Notification)
        registerComponentProgrammatic(
            Vue,
            'notification',
            new NotificationProgrammatic(Vue),
            notificationInjectionKey,
        )
    },
}

export default Plugin

export { NotificationProgrammatic, Notification as BNotification }
