// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'

import Buefy, * as exported from './index'

const {
    ConfigProgrammatic,
    DialogProgrammatic,
    LoadingProgrammatic,
    ModalProgrammatic,
    NotificationProgrammatic,
    SnackbarProgrammatic,
    ToastProgrammatic,
} = exported

/** Everything that opens a component from code, as it is on `$buefy`. */
const entryPoints = [
    ['dialog', 'alert', DialogProgrammatic, exported.useDialog],
    ['dialog', 'confirm', DialogProgrammatic, exported.useDialog],
    ['dialog', 'prompt', DialogProgrammatic, exported.useDialog],
    ['loading', 'open', LoadingProgrammatic, exported.useLoading],
    ['modal', 'open', ModalProgrammatic, exported.useModal],
    ['notification', 'open', NotificationProgrammatic, exported.useNotification],
    ['snackbar', 'open', SnackbarProgrammatic, exported.useSnackbar],
    ['toast', 'open', ToastProgrammatic, exported.useToast],
] as const

type Opener = Record<string, (params: object) => unknown>

const messageFor = (name: string, method: string) =>
    `Buefy: ${name}.${method}() only works in a browser, not on a server. ` +
    'Call it in the browser, for example in onMounted() or in an event handler.'

/** Runs `setup` while the server renders a page with Buefy. */
const renderWith = (setup: () => void) => {
    const app = createSSRApp({
        setup() {
            setup()
            return () => h('p', 'page')
        },
    })
    app.use(Buefy)
    return { app, html: renderToString(app) }
}

describe('opening from code on a server', () => {
    beforeEach(() => {
        // Vue also logs the errors in `setup()`
        vi.spyOn(console, 'warn').mockImplementation(() => {})
    })

    afterEach(() => {
        ConfigProgrammatic.setOptions({ defaultProgrammaticPromise: false })
        vi.unstubAllGlobals()
        vi.restoreAllMocks()
    })

    it('tests every exported method that opens something', () => {
        const methods = Object.entries(exported).flatMap(([name, value]) =>
            name.endsWith('Programmatic') && typeof value === 'function'
                ? Object.getOwnPropertyNames(value.prototype)
                      .filter((method) => method !== 'constructor')
                      .map((method) => `${name}.${method}`)
                : [],
        )
        const tested = entryPoints.map(([, method, { name }]) => `${name}.${method}`)
        expect(tested.sort()).toEqual(methods.sort())
    })

    describe.each(entryPoints)('%s.%s()', (name, method, Programmatic, use) => {
        const message = messageFor(name, method)
        const create = () => new Programmatic() as unknown as Opener

        it('says what to do', () => {
            expect(typeof document).toBe('undefined')
            expect(() => create()[method]({ message: 'Hi' })).toThrow(new Error(message))
        })

        it('says what to do while rendering', async () => {
            const fromUse = renderWith(() => (use() as unknown as Opener)[method]({}))
            await expect(fromUse.html).rejects.toThrow(new Error(message))

            const { app, html } = renderWith(() => {})
            await html
            const $buefy = app.config.globalProperties.$buefy as unknown as Record<string, Opener>
            expect(() => $buefy[name][method]({})).toThrow(new Error(message))
        })

        it('leaves an app alone that defines its own document', () => {
            const createElement = vi.fn(() => {
                throw new Error('reached the document')
            })
            vi.stubGlobal('document', { createElement })
            expect(() => create()[method]({})).toThrow('reached the document')
        })
    })

    it.each(['alert', 'confirm', 'prompt'] as const)(
        'rejects the promise of dialog.%s(), so that a page that handles it still renders',
        async (method) => {
            ConfigProgrammatic.setOptions({ defaultProgrammaticPromise: true })
            const onError = vi.fn()
            const { html } = renderWith(() => {
                const result = exported.useDialog()[method]({ message: 'Hi' })
                ;(result as unknown as Promise<unknown>).catch(onError)
            })
            expect(await html).toBe('<p>page</p>')
            expect(onError.mock.calls).toEqual([[new Error(messageFor('dialog', method))]])
        },
    )

    it('renders a page that only prepares to open something', async () => {
        const { html } = renderWith(() => {
            entryPoints.forEach(([, , Programmatic, use]) => {
                expect(use()).toBeInstanceOf(Programmatic)
                expect(new Programmatic()).toBeInstanceOf(Programmatic)
            })
        })
        expect(await html).toBe('<p>page</p>')
        expect(console.warn).not.toHaveBeenCalled()
    })
})
