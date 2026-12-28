import { afterAll, afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createApp, createSSRApp, h, nextTick } from 'vue'
import type { App, Component, ComponentPublicInstance } from 'vue'
import { renderToString } from 'vue/server-renderer'

// Compiles the library before the first test, because a hook that does it can time out
import '../index'
import type { BuefyConfigOptions } from './config'

type Library = typeof import('../index')

/** A component that shows the default value of some of its props. */
const defaultsOf = (component: Component, ...props: string[]) => ({
    ...(component as object),
    render(this: ComponentPublicInstance) {
        const values = this.$props as Record<string, unknown>
        return h('i', props.map((prop) => JSON.stringify(values[prop])).join())
    },
})

// the options are stored in the module, so each test starts with a new copy of the library
describe('options of an app', () => {
    let library: Library
    let apps: App[]

    const load = async () => {
        vi.resetModules()
        return await import('../index')
    }

    const install = (options?: BuefyConfigOptions, root: Component = { render: () => null }) => {
        const app = createApp(root).use(library, options)
        apps.push(app)
        return app
    }

    const show = (app: App) => {
        const el = document.createElement('div')
        const vm = app.mount(el)
        return { el, vm, text: () => el.textContent }
    }

    /** What `BPagination` uses for its previous icon in this app, for a new component. */
    const iconPrev = (options?: BuefyConfigOptions, before: (app: App) => void = () => {}) => {
        const app = install(options, defaultsOf(library.BPagination as Component, 'iconPrev'))
        before(app)
        return JSON.parse(show(app).text()!)
    }

    beforeEach(async () => {
        library = await load()
        apps = []
        // a notice that closes later would need the document after the last test
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    })

    afterEach(() => {
        vi.useRealTimers()
        apps.forEach((app) => app._container && app.unmount())
        document.body.innerHTML = ''
    })

    describe('two apps', () => {
        it('each use their own options, in both orders', () => {
            const make = (options?: BuefyConfigOptions) =>
                install(options, defaultsOf(library.BPagination as Component, 'iconPrev'))
            const first = make({ defaultIconPrev: 'a' })
            const second = make({ defaultIconPrev: 'b' })
            const third = make()
            expect(show(first).text()).toBe('"a"')
            expect(show(second).text()).toBe('"b"')
            expect(show(third).text()).toBe('"chevron-left"')
        })

        it('use their own functions, also when these are called later', () => {
            const make = (year: number) =>
                install(
                    {
                        defaultDateFormatter: () => `date ${year}`,
                        defaultDateParser: () => new Date(year, 0),
                        defaultDateCreator: () => new Date(year, 1),
                        defaultTimeFormatter: () => `time ${year}`,
                        defaultTimeParser: () => new Date(year, 2),
                        defaultTimeCreator: () => new Date(year, 3),
                        defaultDatetimeCreator: () => new Date(year, 4),
                        defaultColorFormatter: () => `color ${year}`,
                        defaultColorParser: () => new library.Color(year % 256, 0, 0),
                        defaultImageSrcsetFormatter: () => `image ${year}`,
                    },
                    {
                        render: () => [
                            h(library.BDatepicker, { ref: 'date', mobileNative: false }),
                            h(library.BTimepicker, { ref: 'time', mobileNative: false }),
                            h(library.BDatetimepicker, { ref: 'datetime', mobileNative: false }),
                            h(library.BColorpicker, { ref: 'color' }),
                            h(library.BImage, { ref: 'image' }),
                        ],
                    },
                )
            const views = [make(2001), make(2002)].map(show)
            const date = new Date(1990, 0)
            views.forEach(({ vm }, index) => {
                const year = 2001 + index
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const refs = vm.$refs as Record<string, any>
                expect(refs.date.dateFormatter(date, refs.date)).toBe(`date ${year}`)
                expect(refs.date.dateParser('', refs.date)).toEqual(new Date(year, 0))
                expect(refs.date.dateCreator()).toEqual(new Date(year, 1))
                expect(refs.time.timeFormatter(date, refs.time)).toBe(`time ${year}`)
                expect(refs.time.timeParser('', refs.time)).toEqual(new Date(year, 2))
                expect(refs.time.timeCreator()).toEqual(new Date(year, 3))
                expect(refs.datetime.datetimeCreator(date)).toEqual(new Date(year, 4))
                expect(refs.color.colorFormatter(new library.Color())).toBe(`color ${year}`)
                // the template has to call it on the component too, or it can't find its app
                expect(refs.color.$el.querySelector('.color-name').textContent).toBe(
                    `color ${year}`,
                )
                expect(refs.color.colorParser('').red).toBe(year % 256)
                expect(refs.image.srcsetFormatter('', 1, refs.image)).toBe(`image ${year}`)
            })
        })

        it('look for their app again when a prop is removed', async () => {
            const Prev = defaultsOf(library.BPagination as Component, 'iconPrev')
            const make = (defaultIconPrev: string) =>
                install(
                    { defaultIconPrev },
                    {
                        data: () => ({ icon: 'own' as string | undefined }),
                        render(this: { icon?: string }) {
                            return h(Prev, { iconPrev: this.icon })
                        },
                    },
                )
            const views = [make('a'), make('b')].map(show)
            expect(views.map((view) => view.text())).toEqual(['"own"', '"own"'])
            views.forEach(({ vm }) => ((vm as unknown as { icon?: string }).icon = undefined))
            await nextTick()
            expect(views.map((view) => view.text())).toEqual(['"a"', '"b"'])
        })

        it('keep their icon packs apart', () => {
            const pack = (iconPrefix: string) => ({ sizes: { default: null }, iconPrefix })
            library.ConfigProgrammatic.setOptions({ customIconPacks: { all: pack('all-') } })
            const packs = [
                install({ customIconPacks: { one: pack('one-') } }),
                install({ customIconPacks: { two: pack('two-') } }),
            ].map((app) =>
                Object.keys(
                    app.config.globalProperties.$buefy.config.getOptions().customIconPacks!,
                ),
            )
            expect(packs).toEqual([
                ['all', 'one'],
                ['all', 'two'],
            ])
        })

        it('pass their options to the components that they open', async () => {
            const first = install({ defaultDialogConfirmText: 'First' })
            const second = install({ defaultDialogConfirmText: 'Second' })
            const confirm = async (app: App) => {
                app.config.globalProperties.$buefy.dialog.alert('Hello')
                await nextTick()
                const labels = document.querySelectorAll('.dialog .button')
                return labels[labels.length - 1].textContent!.trim()
            }
            expect(await confirm(first)).toBe('First')
            expect(await confirm(second)).toBe('Second')
        })

        it('use their own options in code that runs later', () => {
            const make = (n: number) => {
                const Icon = { props: ['icon'], render: () => h('b', `component ${n}`) }
                const label = `label ${n}`
                return install(
                    {
                        defaultIconPack: `pack${n}`,
                        customIconPacks: {
                            [`pack${n}`]: { sizes: { default: `size${n}` }, iconPrefix: `p${n}-` },
                        },
                        iconAliases: { check: { type: 'css', pack: `pack${n}`, icon: 'ok' } },
                        defaultInputAutocomplete: `auto${n}`,
                        defaultDatetimeFormatter: () => `date ${n}`,
                        defaultDatetimeParser: () => new Date(n, 0),
                        defaultModalCanCancel: n === 1 ? ['x'] : ['escape'],
                        defaultThemeSwitcherLightLabel: `light ${label}`,
                        defaultThemeSwitcherDarkLabel: `dark ${label}`,
                        defaultThemeSwitcherSystemLabel: `system ${label}`,
                        defaultNotificationDuration: n,
                        defaultSnackbarDuration: n * 10,
                        defaultToastDuration: n * 100,
                        defaultContainerElement: `#c${n}`,
                        defaultNoticeQueue: n === 1,
                        defaultCarouselInterval: n * 1000,
                    },
                    {
                        components: { [`Icon${n}`]: Icon },
                        render: () => [
                            h('div', { id: `c${n}` }),
                            h(library.BIcon, { ref: 'icon', icon: 'home' }),
                            h(library.BIcon, { ref: 'alias', alias: 'check' }),
                            h(library.BInput, { ref: 'input' }),
                            h(library.BDatetimepicker, { ref: 'datetime', mobileNative: false }),
                            h(library.BModal, { ref: 'modal', canCancel: true }),
                            h(library.BThemeSwitcher, { ref: 'theme' }),
                            h(library.BToast, { ref: 'toast' }),
                            h(library.BSnackbar, { ref: 'snackbar' }),
                            h(library.BCarousel, { ref: 'carousel', autoplay: true }),
                        ],
                    },
                )
            }
            const timers = vi.spyOn(globalThis, 'setInterval')
            const views = [make(1), make(2)].map((app) => {
                const el = document.createElement('div')
                document.body.append(el)
                return app.mount(el)
            })
            const intervals = timers.mock.calls.map(([, delay]) => delay)
            timers.mockRestore()
            expect(intervals).toEqual(expect.arrayContaining([1000, 2000]))
            views.forEach((vm, index) => {
                const n = index + 1
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const refs = vm.$refs as Record<string, any>
                expect(refs.icon.$el.innerHTML).toContain(`pack${n} p${n}-home size${n}`)
                expect(refs.alias.$el.innerHTML).toContain(`pack${n} p${n}-ok size${n}`)
                expect(refs.input.newAutocomplete).toBe(`auto${n}`)
                expect(refs.input.newIconPack).toBe(`pack${n}`)
                expect(refs.datetime.defaultDatetimeFormatter(new Date())).toBe(`date ${n}`)
                expect(refs.datetime.defaultDatetimeParser('')).toEqual(new Date(n, 0))
                expect(refs.modal.cancelOptions).toEqual([n === 1 ? 'x' : 'escape'])
                expect(refs.theme.options.map((option: { label: string }) => option.label)).toEqual(
                    ['light', 'dark', 'system'].map((theme) => `${theme} label ${n}`),
                )
                expect(refs.toast.newDuration).toBe(n * 100)
                expect(refs.toast.newContainer).toBe(`#c${n}`)
                expect(refs.snackbar.newDuration).toBe(n * 10)
            })
        })

        it('render icons with their own component', () => {
            const both = [1, 2].map((n) => {
                const app = install(
                    { defaultIconComponent: `icon-${n}`, defaultIconPack: 'fas' },
                    { render: () => h(library.BIcon, { icon: 'home' }) },
                )
                app.component(`icon-${n}`, { render: () => h('b', String(n)) })
                return app
            })
            expect(both.map((app) => show(app).text())).toEqual(['1', '2'])
        })

        it('open notices with their own options', async () => {
            const open = (options: BuefyConfigOptions) => {
                const { $buefy } = install(options).config.globalProperties
                $buefy.toast.open('Hello')
                $buefy.snackbar.open('Hello')
                $buefy.notification.open('Hello')
                const dialog = $buefy.dialog.alert('Hello')
                return dialog instanceof Promise
            }
            expect(
                open({
                    defaultToastPosition: 'is-top-left',
                    defaultSnackbarPosition: 'is-top-left',
                    defaultNotificationPosition: 'is-top-left',
                    defaultNoticeQueue: false,
                    defaultProgrammaticPromise: true,
                }),
            ).toBe(true)
            expect(open({ defaultNoticeQueue: false })).toBe(false)
            await nextTick()
            const count = (position: string, notice: string) =>
                document.querySelectorAll(`.notices .${notice}.${position}`).length
            expect(
                [
                    ['is-top-left', 'toast'],
                    ['is-top', 'toast'],
                    ['is-top-left', 'snackbar'],
                    ['is-bottom-right', 'snackbar'],
                    ['is-top-left', 'notification'],
                    ['is-top-right', 'notification'],
                ].map(([position, notice]) => count(position, notice)),
            ).toEqual([1, 1, 1, 1, 1, 1])
        })

        it('render their own options on a server at the same time', async () => {
            vi.useRealTimers() // the components wait for each other
            const Prev = defaultsOf(library.BPagination as Component, 'iconPrev')
            const render = (name: string) => {
                const app = createSSRApp({
                    // continues after the other apps have been installed
                    async setup() {
                        await new Promise((resolve) => setTimeout(resolve))
                        return () => h(Prev)
                    },
                })
                app.use(library, { defaultIconPrev: name })
                return renderToString(app)
            }
            const names = ['a', 'b', 'c', 'd']
            const html = await Promise.all(names.map(render))
            expect(html).toEqual(names.map((name) => `<i>&quot;${name}&quot;</i>`))
        })
    })

    describe('ConfigProgrammatic', () => {
        const { setOptions, getOptions } = {
            setOptions: (options: BuefyConfigOptions) =>
                library.ConfigProgrammatic.setOptions(options),
            getOptions: () => library.ConfigProgrammatic.getOptions(),
        }

        it('loses to the options of an app that is installed later', () => {
            setOptions({ defaultIconPrev: 'shared', defaultIconNext: 'shared' })
            const app = install({ defaultIconPrev: 'app' })
            const options = app.config.globalProperties.$buefy.config.getOptions()
            expect(options.defaultIconPrev).toBe('app')
            expect(options.defaultIconNext).toBe('shared')
        })

        it('wins over the options of every app that is installed', () => {
            const configs = [
                install({ defaultIconPrev: 'a', defaultIconNext: 'a' }),
                install({ defaultIconPrev: 'b', defaultIconNext: 'b' }),
            ].map((app) => app.config.globalProperties.$buefy.config)
            setOptions({ defaultIconPrev: 'x' })
            setOptions({ defaultIconPrev: 'shared' })
            expect(configs.map((config) => config.getOptions().defaultIconPrev)).toEqual([
                'shared',
                'shared',
            ])
            expect(configs.map((config) => config.getOptions().defaultIconNext)).toEqual(['a', 'b'])
            // the last call wins, whichever it is
            configs[0].setOptions({ defaultIconPrev: 'again' })
            expect(configs.map((config) => config.getOptions().defaultIconPrev)).toEqual([
                'again',
                'shared',
            ])
        })

        it('reaches apps that are installed later', () => {
            install({ defaultIconPrev: 'a' })
            setOptions({ defaultIconNext: 'shared' })
            const options = install().config.globalProperties.$buefy.config.getOptions()
            expect(options.defaultIconPrev).toBe('chevron-left')
            expect(options.defaultIconNext).toBe('shared')
        })

        it('is not changed by an object that the caller reuses', () => {
            const configs = [install(), install()].map(
                (app) => app.config.globalProperties.$buefy.config,
            )
            const options = { defaultIconPrev: 'before' }
            setOptions(options)
            options.defaultIconPrev = 'after'
            expect(configs[0].getOptions().defaultIconPrev).toBe('before')
        })

        it('works without the plugin', () => {
            setOptions({ defaultIconPrev: 'shared' })
            const app = createApp(defaultsOf(library.BPagination as Component, 'iconPrev'))
            apps.push(app.use(library.Pagination))
            expect(show(app).text()).toBe('"shared"')
            expect(getOptions().defaultIconPrev).toBe('shared')
        })
    })

    describe('the only app', () => {
        it('has one object with options, whatever changes them', () => {
            const { getOptions, setOptions } = library.ConfigProgrammatic
            setOptions({ defaultIconPrev: '1' })
            const app = install({ defaultIconPrev: '2' })
            const own = app.config.globalProperties.$buefy.config
            const same = () => expect(own.getOptions()).toBe(getOptions())
            same()
            setOptions({ defaultIconPrev: '3' })
            setOptions({ defaultIconPrev: '4' })
            same()
            own.setOptions({ defaultIconPrev: '5' })
            same()
            // a second `install` with another function, which Vue doesn't recognize
            app.use({ install: library.install }, { defaultIconNext: '6' })
            same()
            // not documented, but it works
            getOptions().defaultTrapFocus = false
            expect(own.getOptions()).toMatchObject({
                defaultIconPrev: '5',
                defaultIconNext: '6',
                defaultTrapFocus: false,
            })
        })

        it('can change its options before a component is created', () => {
            expect(
                iconPrev({ defaultIconPrev: 'a' }, (app) =>
                    app.config.globalProperties.$buefy.config.setOptions({ defaultIconPrev: 'b' }),
                ),
            ).toBe('b')
        })

        it('shares its options with useConfigComponent()', () => {
            let config: ReturnType<Library['useConfigComponent']>
            const app = install(undefined, {
                setup() {
                    config = library.useConfigComponent()
                    return () => null
                },
            })
            show(app)
            expect(config!).toBe(app.config.globalProperties.$buefy.config)
        })

        it('does not notice a change to the object that it passed', () => {
            const options = { defaultIconPrev: 'a' }
            expect(iconPrev(options, () => (options.defaultIconPrev = 'b'))).toBe('a')
        })

        it('uses defaultDatepickerNearbyMonthDays in BDatetimepicker', () => {
            const app = install(
                { defaultDatepickerNearbyMonthDays: false },
                defaultsOf(library.BDatetimepicker as Component, 'nearbyMonthDays'),
            )
            expect(show(app).text()).toBe('false')
        })
    })

    describe('BuefyOptions', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

        beforeEach(() => void warn.mockClear())
        afterAll(() => warn.mockRestore())

        const create = (root: Component = { render: () => null }) => {
            const app = createApp(root)
            apps.push(app)
            return app
        }
        const optionsOf = (app: App) => app.config.globalProperties.$buefy.config.getOptions()

        it('sets the options of its app only, without components', () => {
            const Prev = defaultsOf(library.BPagination as Component, 'iconPrev')
            const first = create(Prev).use(library.BuefyOptions, { defaultIconPrev: 'a' })
            const second = create(Prev).use(library.BuefyOptions)
            expect(show(first).text()).toBe('"a"')
            expect(show(second).text()).toBe('"chevron-left"')
            expect(Object.keys(first._context.components)).toEqual([])
            expect(Object.keys(first.config.globalProperties.$buefy)).toEqual(['config'])
        })

        it.each(['before', 'after'])('works %s the full plugin', (order) => {
            let injected: unknown
            const app = create({
                setup() {
                    injected = library.useConfigComponent()
                    return () => null
                },
            })
            const options = { defaultIconPrev: 'options', defaultIconNext: 'options' }
            if (order === 'before') app.use(library.BuefyOptions, options)
            app.use(library.default, { defaultIconPrev: 'full', defaultLocale: 'de' })
            if (order === 'after') app.use(library.BuefyOptions, options)
            show(app)
            expect(optionsOf(app)).toMatchObject({
                defaultIconPrev: order === 'before' ? 'full' : 'options',
                defaultIconNext: 'options',
                defaultLocale: 'de',
            })
            expect(injected).toBe(app.config.globalProperties.$buefy.config)
            expect(warn).not.toHaveBeenCalled()
        })

        it('keeps its options if the full plugin has none', () => {
            const app = create().use(library.BuefyOptions, { defaultLocale: 'de' })
            expect(optionsOf(app.use(library.default)).defaultLocale).toBe('de')
        })

        it('is ignored by Vue the second time', () => {
            const app = create().use(library.BuefyOptions, { defaultLocale: 'de' })
            app.use(library.BuefyOptions, { defaultLocale: 'fr' })
            expect(optionsOf(app).defaultLocale).toBe('de')
            expect(warn).toHaveBeenCalledTimes(1)
            app.config.globalProperties.$buefy.config.setOptions({ defaultLocale: 'fr' })
            expect(optionsOf(app).defaultLocale).toBe('fr')
        })

        it.each(['before', 'after'])('works %s the plugin of a single component', (order) => {
            const app = create()
            const options = { defaultToastPosition: 'is-bottom-left' as const }
            if (order === 'before') app.use(library.BuefyOptions, options)
            app.use(library.Toast).use(library.Dialog)
            if (order === 'after') app.use(library.BuefyOptions, options)
            const { $buefy } = app.config.globalProperties
            expect(Object.keys($buefy).sort()).toEqual(['config', 'dialog', 'toast'])
            $buefy.toast.open('Hello')
            expect(document.querySelector('.toast.is-bottom-left')).not.toBeNull()
            expect(warn).not.toHaveBeenCalled()
        })

        // `default` is the full plugin
        it.each(['BuefyOptions', 'default'] as const)(
            '%s keeps apart an app that takes over what another one provides',
            (name) => {
                const plugin = library[name]
                const first = create().use(plugin, { defaultLocale: 'de' })
                const second = create()
                Object.assign(second._context.provides, first._context.provides)
                second.use(plugin, { defaultLocale: 'fr' })
                expect(optionsOf(second).defaultLocale).toBe('fr')
                second.config.globalProperties.$buefy.config.setOptions({ defaultLocale: 'it' })
                expect(optionsOf(second).defaultLocale).toBe('it')
                expect(optionsOf(first).defaultLocale).toBe('de')
            },
        )

        it('leaves the rest of an existing $buefy alone', () => {
            const app = create()
            const mine = { mine: true } as unknown as typeof app.config.globalProperties.$buefy
            app.config.globalProperties.$buefy = mine
            app.use(library.BuefyOptions, { defaultLocale: 'de' })
            expect(app.config.globalProperties.$buefy).toBe(mine)
            expect(mine).toMatchObject({ mine: true })
            expect(optionsOf(app).defaultLocale).toBe('de')
        })

        it('still works if another plugin replaces $buefy later', () => {
            let locale: unknown
            const app = create({
                setup() {
                    locale = library.useConfigComponent()!.getOptions().defaultLocale
                    return () => null
                },
            }).use(library.BuefyOptions, { defaultLocale: 'de' })
            app.config.globalProperties.$buefy = {} as never
            show(app)
            expect(locale).toBe('de')
        })
    })

    // apps do this to change a default everywhere
    describe('a component with another default for a function', () => {
        const date = new Date(2026, 0, 15)
        const format = (component: Component, options?: BuefyConfigOptions) => {
            const app = install(options, {
                render: () => h(component, { ref: 'picker', mobileNative: false }),
            })
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const picker = show(app).vm.$refs.picker as any
            return picker.dateFormatter(date, picker)
        }
        const mine = () => 'mine'

        it('uses a default that is replaced in a copy of the prop', () => {
            const { props } = library.BDatepicker
            const dateFormatter = { ...props.dateFormatter, default: mine }
            expect(
                format({ extends: library.BDatepicker, props: { dateFormatter } } as Component),
            ).toBe('mine')
        })

        it('uses a default that is replaced in the component', () => {
            library.BDatepicker.props.dateFormatter.default = mine
            expect(format(library.BDatepicker)).toBe('mine')
        })

        it('can pass on the default of Buefy', () => {
            const { default: original } = library.BDatepicker.props.dateFormatter
            const Wrapper = {
                props: { formatter: { type: Function, default: original } },
                render(this: { formatter: typeof original }) {
                    return h(library.BDatepicker, {
                        dateFormatter: this.formatter,
                        mobileNative: false,
                    })
                },
            }
            const views = ['a', 'b'].map((text) =>
                show(install({ defaultDateFormatter: () => text }, { render: () => h(Wrapper) })),
            )
            const picker = views[0].vm.$.subTree.component!.subTree.component!.proxy as unknown as {
                formattedValue: string
                dateFormatter: typeof original
            }
            expect(picker.dateFormatter(date, picker as never)).toBe('a')
            // without a component
            expect(original(date, picker as never)).toBe('b')
        })
    })

    describe('an app with a copy of the globalProperties of another one', () => {
        it('sees changes, but does not change the other one when Buefy is installed', () => {
            const first = install({ defaultIconPrev: 'a' })
            install()
            const copy = createApp(defaultsOf(library.BPagination as Component, 'iconPrev'))
            apps.push(copy)
            Object.assign(copy.config.globalProperties, first.config.globalProperties)
            const { config } = first.config.globalProperties.$buefy
            config.setOptions({ defaultIconPrev: 'b' })
            expect(show(copy).text()).toBe('"b"')
            copy.use(library.default, { defaultIconPrev: 'c' })
            expect(config.getOptions().defaultIconPrev).toBe('b')
        })
    })

    describe('an app that shares the globalProperties of the page, but not its config', () => {
        // the app of an opened modal can have its own `config`, for example with another `idPrefix`
        it.each(['BuefyOptions', 'default'] as const)('keeps the options with %s', (name) => {
            const page = install({ defaultIconPrev: 'page' })
            const { config } = page.config.globalProperties.$buefy
            const opened = createApp({})
            opened._context.config = { ...page.config }
            opened._context.provides = page._context.provides
            opened._context.components = page._context.components
            // the full plugin provides its other parts again
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
            onTestFinished(() => warn.mockRestore())

            opened.use(library[name], { defaultIconNext: 'opened' })

            expect(page.config.globalProperties.$buefy.config).toBe(config)
            expect(config.getOptions()).toMatchObject({
                defaultIconPrev: 'page',
                defaultIconNext: 'opened',
            })
        })

        it.each(['BuefyOptions', 'default'] as const)(
            'keeps them in a modal with %s',
            async (name) => {
                const page = install({ defaultIconPrev: 'page' })
                const { $buefy } = page.config.globalProperties
                const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
                onTestFinished(() => warn.mockRestore())
                const content = {
                    created(this: ComponentPublicInstance) {
                        this.$.appContext.app.use(library[name], { defaultIconNext: 'opened' })
                    },
                    render: () => h('p'),
                }

                $buefy.modal.open({ component: content })
                await nextTick()

                expect(document.querySelector('.modal p')).not.toBeNull()
                expect($buefy.config.getOptions()).toMatchObject({
                    defaultIconPrev: 'page',
                    defaultIconNext: 'opened',
                })
            },
        )
    })

    it.each(['BuefyOptions', 'default'] as const)(
        'keeps the options of %s if the app replaces its globalProperties',
        (name) => {
            const app = createApp({}).use(library[name], { defaultIconPrev: 'a' })
            install({ defaultIconPrev: 'other' })
            const { $buefy } = app.config.globalProperties
            app.config.globalProperties = { ...app.config.globalProperties }

            $buefy.config.setOptions({ defaultIconNext: 'b' })
            $buefy.config.setOptions({ defaultLocale: 'de' })

            expect($buefy.config.getOptions()).toMatchObject({
                defaultIconPrev: 'a',
                defaultIconNext: 'b',
                defaultLocale: 'de',
            })
            // the other plugin finds the same object. The full one provides its other parts again
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
            onTestFinished(() => warn.mockRestore())
            app.use(name === 'default' ? library.BuefyOptions : library.default)
            expect(app.config.globalProperties.$buefy.config).toBe($buefy.config)
        },
    )

    it.each(['BuefyOptions', 'default'] as const)(
        'gives %s to setup() of an app with the same globalProperties',
        (name) => {
            const page = createApp({}).use(library[name], { defaultIconPrev: 'a' })
            const app = createApp({})
            app.config.globalProperties = page.config.globalProperties
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
            onTestFinished(() => warn.mockRestore())

            app.use(library[name], { defaultIconNext: 'b' })

            const provided = app._context.provides as Record<symbol, unknown>
            const { config } = page.config.globalProperties.$buefy
            expect(Object.getOwnPropertySymbols(provided).map((key) => provided[key])).toContain(
                config,
            )
            expect(warn).not.toHaveBeenCalled()
        },
    )

    describe('without an app', () => {
        it('uses the options of all apps, as before 3.6', async () => {
            install({ defaultDialogConfirmText: 'First', defaultDialogCancelText: 'First' })
            install({ defaultDialogConfirmText: 'Second' })
            new library.DialogProgrammatic().confirm({ message: 'Hello' })
            await nextTick()
            const labels = Array.from(document.querySelectorAll('.dialog .button'), (button) =>
                button.textContent!.trim(),
            )
            expect(labels.sort()).toEqual(['First', 'Second'])
        })

        it('keeps the options of the page when a widget installs Buefy later', () => {
            install({ defaultToastPosition: 'is-bottom', defaultIconPack: 'fas' })
            install()
            new library.ToastProgrammatic().open('Hello')
            expect(document.querySelector('.notices.is-bottom .toast')).not.toBeNull()
            expect(library.ConfigProgrammatic.getOptions().defaultIconPack).toBe('fas')
        })

        it('finds the icon aliases of all apps, or of one', () => {
            const alias = (icon: string) => ({ type: 'css' as const, pack: 'mdi', icon })
            const first = install({ iconAliases: { first: alias('a') } })
            const second = install({ iconAliases: { second: alias('b') } })
            const { getIconAliases, resolveAlias } = library
            expect(getIconAliases()).toMatchObject({ first: alias('a'), second: alias('b') })
            expect(resolveAlias('first')).toEqual(alias('a'))
            expect(resolveAlias('first', first)).toEqual(alias('a'))
            expect(resolveAlias('first', second)).toBeUndefined()
            expect(resolveAlias('second', second._context)).toEqual(alias('b'))
            // `map` passes the index as the app, which has to be valid and harmless
            expect(['first', 'second'].map(resolveAlias)).toEqual([alias('a'), alias('b')])
            expect([0, 1].map(getIconAliases)).toEqual([getIconAliases(), getIconAliases()])
        })
    })

    it('does not depend on earlier tests with Vue Test Utils', () => {
        const Prev = defaultsOf(library.BPagination as Component, 'iconPrev')
        const text = (options?: BuefyConfigOptions) =>
            // not unmounted, as in most tests
            mount(Prev, { global: { plugins: [[library.default, options]] } }).text()
        expect(text({ defaultIconPrev: 'a' })).toBe('"a"')
        expect(text()).toBe('"chevron-left"')
        expect(text({ defaultIconPrev: 'b' })).toBe('"b"')
    })

    it('keeps two copies of the library apart', async () => {
        const other = await load()
        const app = install(
            { defaultIconPrev: 'a' },
            defaultsOf(other.BPagination as Component, 'iconPrev'),
        )
        expect(show(app).text()).toBe('"chevron-left"')
    })
})
