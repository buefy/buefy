import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp, createSSRApp, defineComponent, h } from 'vue'
import type { App } from 'vue'
import { renderToString } from 'vue/server-renderer'

type Library = typeof import('../index')

const path = 'M1,1H2'
const drawn = `<path fill="currentColor" d="${path}">`

/**
 * `BIcon` only gets the code for adapters when something sets options. That is kept for the whole
 * module, so each test starts with a new copy of the library, as an app does.
 */
describe('the way from BIcon to the code for adapters', () => {
    let library: Library
    beforeEach(async () => {
        vi.resetModules()
        library = await import('../index')
    })

    const icons = () => library.pathIcons({ home: path })
    const Page = defineComponent({
        setup: () => () => h(library.BIcon, { icon: 'home' }),
    })
    const htmlOf = (app: App) => app.mount(document.createElement('div')).$el.outerHTML

    it.each<[string, (app: App) => unknown]>([
        ['app.use(Buefy, options)', (app) => app.use(library.default, { icons: icons() })],
        [
            'app.use(BuefyOptions, options)',
            (app) => app.use(library.BuefyOptions, { icons: icons() }),
        ],
        [
            '$buefy.config.setOptions()',
            (app) => {
                app.use(library.BuefyOptions)
                app.config.globalProperties.$buefy.config.setOptions({ icons: icons() })
            },
        ],
        [
            'ConfigProgrammatic.setOptions()',
            () => library.ConfigProgrammatic.setOptions({ icons: icons() }),
        ],
        [
            'ConfigProgrammatic.setOptions() after an app got its options',
            (app) => {
                app.use(library.BuefyOptions, { defaultIconPack: 'fas' })
                library.ConfigProgrammatic.setOptions({ icons: icons() })
            },
        ],
    ])('is there with %s', (_name, setOptions) => {
        const app = createApp(Page)
        setOptions(app)
        expect(htmlOf(app)).toContain(drawn)
    })

    it('is there for a second app, and only draws for the one with the option', () => {
        const first = createApp(Page).use(library.BuefyOptions, { icons: icons() })
        const second = createApp(Page).use(library.BuefyOptions)
        expect(htmlOf(first)).toContain(drawn)
        expect(htmlOf(second)).toBe(
            '<span class="icon"><i class="mdi mdi-home mdi-24px"></i></span>',
        )
    })

    it('is there on a server, for each app with its own adapters', async () => {
        const render = (d: string) =>
            renderToString(
                createSSRApp(Page).use(library.BuefyOptions, {
                    icons: library.pathIcons({ home: d }),
                }),
            )
        const pages = await Promise.all(['M1', 'M2', 'M3'].map(render))
        expect(pages.map((page) => / d="(M\d)"/.exec(page)?.[1])).toEqual(['M1', 'M2', 'M3'])
    })

    describe('in an app that never sets options', () => {
        it('draws the icons as before', () => {
            expect(mount(library.BIcon, { props: { icon: 'home' } }).html()).toBe(
                '<span class="icon"><i class="mdi mdi-home mdi-24px"></i></span>',
            )
            expect(
                mount(library.BIcon, { props: { alias: 'menuDown' } })
                    .find('path')
                    .exists(),
            ).toBe(true)
        })

        it('warns about meaning, which has no list of names there', () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
            const wrapper = mount(library.BIcon, { props: { meaning: 'close' } })
            expect(wrapper.html()).toBe(
                '<span class="icon"><i class="mdi mdi- mdi-24px"></i></span>',
            )
            expect(warn).toHaveBeenCalledOnce()
            expect(String(warn.mock.calls[0][0])).toContain('BuefyOptions')
            warn.mockRestore()
        })

        it('knows meaning as soon as the app has options, also empty ones', () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
            const app = createApp({ render: () => h(library.BIcon, { meaning: 'close' }) })
            app.use(library.BuefyOptions)
            expect(htmlOf(app)).toBe(
                '<span class="icon"><i class="mdi mdi-close mdi-24px"></i></span>',
            )
            expect(warn).not.toHaveBeenCalled()
            warn.mockRestore()
        })
    })
})
