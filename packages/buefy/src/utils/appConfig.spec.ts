import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createApp, createSSRApp, h, nextTick } from 'vue'
import type { App, Component, ComponentPublicInstance } from 'vue'
import { renderToString } from 'vue/server-renderer'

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
    })

    afterEach(() => {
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

        it('render their own options on a server at the same time', async () => {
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
