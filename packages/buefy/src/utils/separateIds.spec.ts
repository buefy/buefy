/* eslint-disable vue/one-component-per-file */
import { afterEach, describe, expect, it, vi } from 'vitest'
import * as Vue from 'vue'
import type { App, AppConfig, ComponentInternalInstance } from 'vue'

import Buefy, {
    copyAppContext,
    DialogProgrammatic,
    LoadingProgrammatic,
    ModalProgrammatic,
    NotificationProgrammatic,
    SnackbarProgrammatic,
    ToastProgrammatic,
} from '../index'

type Config = AppConfig & { idPrefix?: string }
type Opened = { $: ComponentInternalInstance; close: () => void }

const { createApp, defineComponent, getCurrentInstance, h, nextTick, version } = Vue

/** Vue 3.5 has it. For older versions, this counts for each app too. */
const vueUseId = (Vue as { useId?: () => string }).useId
const counts = new WeakMap<object, number>()
const useId =
    vueUseId ??
    (() => {
        const { appContext } = getCurrentInstance()!
        const count = counts.get(appContext) ?? 0
        counts.set(appContext, count + 1)
        return `${(appContext.config as Config).idPrefix || 'v'}-${count}`
    })

const WithId = defineComponent({
    setup() {
        const id = useId()
        return () => h('i', { id })
    },
})

const content = () => [h('div', [h(WithId), h(WithId)])]
const notice = () => ({ message: content(), indefinite: true, queue: false })

const open: Record<string, (app?: App) => unknown> = {
    dialog: (app) => new DialogProgrammatic(app).confirm({ message: content() as never }),
    modal: (app) => new ModalProgrammatic(app).open({ content: content() }),
    notification: (app) => new NotificationProgrammatic(app).open(notice()),
    snackbar: (app) => new SnackbarProgrammatic(app).open(notice()),
    toast: (app) => new ToastProgrammatic(app).open(notice()),
}

const ids = () => Array.from(document.querySelectorAll('i'), ({ id }) => id)

describe('ids of what is opened from code (#4729)', () => {
    const apps: App[] = []
    const opened: Opened[] = []

    const mountPage = (idPrefix?: string) => {
        const app = createApp({ render: () => h('main', [h(WithId), h(WithId)]) })
        app.use(Buefy)
        if (idPrefix) (app.config as Config).idPrefix = idPrefix
        app.mount(document.body.appendChild(document.createElement('div')))
        apps.push(app)
        return app
    }
    const keep = (instance: unknown) => {
        opened.push(instance as Opened)
        return (instance as Opened).$.appContext
    }

    afterEach(() => {
        vi.unstubAllGlobals()
        opened.splice(0).forEach(({ $ }) => $.appContext.app.unmount())
        apps.splice(0).forEach((app) => app.unmount())
        document.body.innerHTML = ''
    })

    it('tests the function of Vue if there is one', () => {
        const [major, minor] = version.split('.').map(Number)
        expect(vueUseId !== undefined).toBe(major > 3 || minor >= 5)
    })

    it.each([undefined, 'shop'])(
        'are all different, with the prefix %s on the page',
        async (page) => {
            const app = mountPage(page)
            for (const name of Object.keys(open)) {
                keep(open[name](app))
                const { app: inner } = keep(open[name](app))
                keep(open[name](inner)) // from inside of the opened one
                keep(open[name]()) // without the app of the page
            }
            await nextTick()
            const all = ids()
            expect(all).toHaveLength(2 + Object.keys(open).length * 4 * 2)
            expect(new Set(all).size).toBe(all.length)
            // valid in a selector, as those of Vue
            all.forEach((id) => expect(document.querySelectorAll(`#${id}`)).toHaveLength(1))

            expect(all.slice(0, 2)).toEqual([`${page ?? 'v'}-0`, `${page ?? 'v'}-1`])
            const withPrefix = all.filter((id) => id.startsWith(`${page ?? 'v'}-`))
            expect(withPrefix).toHaveLength(
                page ? 2 + Object.keys(open).length * 3 * 2 : all.length,
            )
        },
    )

    it('are different for a loading too, which a mixin can give an id', () => {
        const app = mountPage()
        const loading = new LoadingProgrammatic(app)
        const prefixes = [loading, loading, new LoadingProgrammatic()].map(
            (from) => (keep(from.open({})).config as Config).idPrefix,
        )
        expect(new Set(prefixes).size).toBe(3)
        expect(prefixes).not.toContain(undefined)
    })

    it('are different with two copies of the library', async () => {
        // like the bundles of two components, which both include their own copy
        const app = mountPage()
        keep(open.modal(app))
        vi.resetModules()
        const other = await import('../components/modal')
        expect(other.ModalProgrammatic).not.toBe(ModalProgrammatic)
        keep(new other.ModalProgrammatic(app).open({ content: content() }))
        await nextTick()
        expect(new Set(ids()).size).toBe(6)
    })

    it('are the only difference to the config of the page', () => {
        const app = mountPage()
        const { config } = keep(open.modal(app))
        expect('idPrefix' in app.config).toBe(false)
        expect(config.globalProperties).toBe(app.config.globalProperties)
        // in both directions, also later
        const handlers = [vi.fn(), vi.fn()]
        app.config.errorHandler = handlers[0]
        expect(config.errorHandler).toBe(handlers[0])
        config.errorHandler = handlers[1]
        expect(app.config.errorHandler).toBe(handlers[1])
    })

    it('do not keep copyAppContext() from working on a server', () => {
        const [from, to] = [createApp({}), createApp({})]
        vi.stubGlobal('document', undefined)
        copyAppContext(from, to)
        expect(to._context.config).toBe(from.config)
    })
})
