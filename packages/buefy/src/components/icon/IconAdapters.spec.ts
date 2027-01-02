/* eslint vitest/expect-expect: ["error", { "assertFunctionNames": ["expect", "expectHtml"] }] */
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { createSSRApp, defineComponent, h, nextTick, shallowRef } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { BIcon, buefyIcons, componentIcons, pathIcons } from '@components/icon'
import type { IconAdapter, IconRequest } from '@components/icon'
import BInput from '@components/input/Input.vue'
import BNumberinput from '@components/numberinput/Numberinput.vue'
import BPagination from '@components/pagination/Pagination.vue'
import BRate from '@components/rate/Rate.vue'
import BTable from '@components/table/Table.vue'
import BThemeSwitcher from '@components/themeswitcher/ThemeSwitcher.vue'
import config from '@utils/config'
import { enableIconDrawing } from '@utils/iconDrawing'
import { comparableHtml, part } from '../../../test-adapters/parts'

// these tests change `config` itself, and not with a function that sets options
enableIconDrawing()

/** Stands for an icon of a library of components, such as Lucide. */
const fakeIcon = (name: string) =>
    defineComponent({
        name,
        props: { strokeWidth: Number },
        render() {
            return h('svg', { 'data-icon': name, 'data-width': this.strokeWidth })
        },
    })
const XIcon = fakeIcon('XIcon')
const ChevronLeftIcon = fakeIcon('ChevronLeftIcon')
const HomeIcon = fakeIcon('HomeIcon')

/** Stands for a library of paths, such as `@mdi/js`. */
const paths = { home: 'M1,1H2', previous: 'M3,3H4', 'arrow-left': 'M5,5H6' }

const htmlOf = (props: Record<string, unknown>) => mount(BIcon, { props }).html()

const expectHtml = (actual: string, expected: string) =>
    expect(comparableHtml(actual)).toBe(comparableHtml(expected))

describe('icon adapters', () => {
    const original = { ...config }
    afterEach(() => {
        Object.assign(config, original)
    })

    describe('without the icons option', () => {
        it('renders the HTML of the icon packs, the component and the aliases', () => {
            expectHtml(
                htmlOf({ icon: 'eye', customClass: 'x' }),
                '<span class="icon"><i class="mdi mdi-eye mdi-24px x"></i></span>',
            )
            expectHtml(
                htmlOf({ icon: 'chevron-left', pack: 'fas', both: true, size: 'is-medium' }),
                '<span class="icon is-medium"><i class="fas fa-angle-left fa-lg"></i></span>',
            )
            expectHtml(
                htmlOf({ alias: 'menuDown' }),
                // the empty class is what Vue has always rendered here in jsdom
                '<span class="icon"><svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" class="" aria-hidden="true"><path fill="currentColor" d="M7,10L12,15L17,10H7Z"></path></svg></span>',
            )
            const FontAwesomeIcon = defineComponent({
                props: { icon: Array, size: String },
                render() {
                    return h('b', { 'data-icon': this.icon!.join(), 'data-size': this.size })
                },
            })
            config.defaultIconComponent = 'font-awesome-icon'
            const wrapper = mount(BIcon, {
                props: { icon: 'eye', pack: 'fas', size: 'is-large' },
                global: { components: { FontAwesomeIcon } },
            })
            expectHtml(
                wrapper.html(),
                '<span class="icon is-large"><b data-icon="fas,eye" data-size="2x" class=""></b></span>',
            )
        })

        // Font Awesome's component sets `aria-hidden` on its own root. A prop without a value
        // from `BIcon` would take it away.
        it('leaves the root of a component as the component made it', () => {
            const OwnIcon = defineComponent({
                props: { icon: [Array, String], size: String },
                render: () => h('svg', { 'aria-hidden': 'true', role: 'img' }),
            })
            const expected =
                '<span class="icon"><svg aria-hidden="true" role="img" class=""></svg></span>'
            const global = { components: { OwnIcon } }
            expectHtml(
                mount(BIcon, { props: { icon: 'eye', component: 'own-icon' }, global }).html(),
                expected,
            )
            config.iconAliases = { own: { type: 'component', component: OwnIcon, icon: 'eye' } }
            expectHtml(htmlOf({ alias: 'own' }), expected)
            config.defaultIconComponent = 'own-icon'
            expectHtml(mount(BIcon, { props: { icon: 'eye' }, global }).html(), expected)
        })

        it('shows the alias of a meaning that no icon font has', () => {
            expect(htmlOf({ meaning: 'dropdown' })).toBe(htmlOf({ alias: 'menuDown' }))
            expect(htmlOf({ meaning: 'themeDark' })).toBe(htmlOf({ alias: 'themeDark' }))
            expect(htmlOf({ meaning: 'themeDark' })).toContain('<path')
        })
    })

    describe('buefyIcons', () => {
        it('draws the icons of Buefy, and leaves the icons of the app to the pack', () => {
            config.icons = buefyIcons
            const own = mount(BIcon, { props: { icon: 'chevron-left', both: true } })
            expect(own.find('i').exists()).toBe(false)
            expect(own.get('svg').attributes('aria-hidden')).toBe('true')
            expect(own.get('path').attributes('d')).toMatch(/^M15\.41/)

            expectHtml(
                htmlOf({ icon: 'home' }),
                '<span class="icon"><i class="mdi mdi-home mdi-24px"></i></span>',
            )
            // the same name without `both` is a name of the app
            expect(
                mount(BIcon, { props: { icon: 'chevron-left' } })
                    .find('i')
                    .exists(),
            ).toBe(true)
        })

        it('has a path for every meaning', () => {
            const names = [
                ...['chevron-left', 'chevron-right', 'arrow-up', 'check', 'check-circle'],
                ...['alert-circle', 'alert-circle-outline', 'alert', 'information', 'eye'],
                ...['eye-off', 'plus', 'minus', 'close', 'close-circle', 'delete', 'menu-right'],
                ...['menu-down', 'loading', 'folder-outline', 'folder-open-outline'],
                'file-outline',
            ]
            config.icons = buefyIcons
            for (const icon of names) {
                const path = mount(BIcon, { props: { icon, both: true } }).find('path')
                expect(path.exists()).toBe(true)
                expect(path.attributes('d')).toMatch(/^M/)
            }
        })

        it('falls back to the icon pack for a meaning without an adapter', () => {
            expectHtml(
                htmlOf({ meaning: 'danger' }),
                '<span class="icon"><i class="mdi mdi-alert-circle mdi-24px"></i></span>',
            )
            expectHtml(
                htmlOf({ meaning: 'danger', pack: 'fas' }),
                '<span class="icon"><i class="fas fa-exclamation-circle"></i></span>',
            )
        })

        it('draws the shape of the Material Design name, if a meaning has two', () => {
            config.icons = buefyIcons
            const d = (icon: string) =>
                mount(BIcon, { props: { icon, both: true } })
                    .get('path')
                    .attributes('d')
            expect(d('check-circle')).not.toBe(d('check'))
            expect(d('alert-circle-outline')).not.toBe(d('alert-circle'))
        })

        it('draws the icons that come by alias the same as without it', () => {
            const before = htmlOf({ alias: 'themeDark' })
            config.icons = buefyIcons
            const after = mount(BIcon, { props: { alias: 'themeDark' } })
            expect(after.get('path').attributes('d')).toBe(/ d="([^"]+)"/.exec(before)![1])
        })

        it('marks the box of an icon that comes by alias', () => {
            config.icons = buefyIcons
            expect(mount(BIcon, { props: { alias: 'themeDark' } }).classes()).toContain(
                'has-adapter-icon',
            )
        })

        it('draws an icon that is asked for by its meaning', () => {
            config.icons = buefyIcons
            expect(
                mount(BIcon, { props: { meaning: 'close' } })
                    .find('path')
                    .exists(),
            ).toBe(true)
        })
    })

    describe('the meaning of a request', () => {
        const meaningOf = (props: Record<string, unknown>) => {
            let meaning: string | undefined
            config.icons = (request) => {
                meaning = request.meaning
                return null
            }
            mount(BIcon, { props })
            return meaning
        }

        it('comes from the Material Design name of an icon of Buefy', () => {
            expect(meaningOf({ icon: 'check-circle', both: true })).toBe('success')
            expect(meaningOf({ icon: 'check-circle' })).toBeUndefined()
        })

        it('comes from the prop, while the icon is the one of the meaning', () => {
            expect(meaningOf({ meaning: 'star' })).toBe('star')
            expect(meaningOf({ meaning: 'star', icon: 'star' })).toBe('star')
            expect(meaningOf({ meaning: 'star', icon: 'heart' })).toBeUndefined()
            expect(meaningOf({ meaning: 'success', icon: 'check-circle' })).toBe('success')
        })

        it('comes from the alias of an icon of Buefy', () => {
            expect(meaningOf({ alias: 'menuDown' })).toBe('dropdown')
            expect(meaningOf({ alias: 'themeDark' })).toBe('themeDark')
            expect(meaningOf({ alias: 'checkboxOn' })).toBeUndefined()
        })
    })

    describe('what BIcon adds to the answer of an adapter', () => {
        it('marks an icon that points to a side, for right-to-left pages', () => {
            config.icons = [componentIcons({ next: HomeIcon }), buefyIcons]
            const html = (icon: string) => htmlOf({ icon, both: true, customClass: 'c' })
            expect(html('chevron-left')).toContain('class="c b-icon-points-left"')
            expect(html('chevron-right')).toContain('class="c b-icon-points-right"')
            expect(html('menu-right')).toContain('class="c b-icon-points-right"')
            expect(html('menu-down')).toContain('class="c"')
        })

        it('spins the loading icon', () => {
            config.icons = buefyIcons
            const wrapper = mount(BIcon, { props: { icon: 'loading', both: true } })
            expect(wrapper.classes()).toEqual(['icon', 'has-adapter-icon', 'has-spinning-icon'])
        })

        it('adds none of it without an adapter', () => {
            expectHtml(
                htmlOf({ icon: 'loading', both: true }),
                '<span class="icon"><i class="mdi mdi-loading mdi-24px"></i></span>',
            )
            expectHtml(
                htmlOf({ icon: 'chevron-left', both: true }),
                '<span class="icon"><i class="mdi mdi-chevron-left mdi-24px"></i></span>',
            )
        })
    })

    describe('what an adapter gets and answers', () => {
        it('gets the name, the meaning, the pack and the size', () => {
            const requests: IconRequest[] = []
            config.icons = (request) => {
                requests.push(request)
                return null
            }
            mount(BIcon, { props: { icon: 'home', pack: 'x', size: 'is-small' } })
            mount(BIcon, { props: { icon: 'arrow-up', both: true } })
            mount(BIcon, { props: { icon: 'rocket', both: true } })
            mount(BIcon, { props: { alias: 'menuDown' } })
            expect(requests).toEqual([
                { meaning: undefined, name: 'home', alias: undefined, pack: 'x', size: 'is-small' },
                {
                    meaning: 'sortAscending',
                    name: 'arrow-up',
                    alias: undefined,
                    pack: undefined,
                    size: undefined,
                },
                {
                    meaning: undefined,
                    name: 'rocket',
                    alias: undefined,
                    pack: undefined,
                    size: undefined,
                },
                {
                    meaning: 'dropdown',
                    name: '',
                    alias: 'menuDown',
                    pack: undefined,
                    size: undefined,
                },
            ])
        })

        it('has the size and color of BIcon', () => {
            config.icons = pathIcons(paths, '0 0 2 2')
            expect(htmlOf({ icon: 'home', size: 'is-large', type: 'is-danger' })).toContain(
                '<span class="icon has-text-danger is-large has-adapter-icon">',
            )
        })

        it('renders paths, with the class from BIcon', () => {
            config.icons = pathIcons(paths, '0 0 2 2')
            const html = htmlOf({ icon: 'home', customClass: 'c' })
            expect(html).toContain('<svg viewBox="0 0 2 2"')
            expect(html).toContain('class="c" aria-hidden="true"')
            expect(html).toContain('d="M1,1H2"')
        })

        it('renders components, with their props', () => {
            config.icons = componentIcons(
                { home: HomeIcon, close: XIcon },
                { props: { strokeWidth: 1.5 }, stroke: true },
            )
            const wrapper = mount(BIcon, { props: { icon: 'home', customClass: 'c' } })
            expectHtml(
                wrapper.html(),
                '<span class="icon has-adapter-icon has-stroke-icon"><svg data-icon="HomeIcon" data-width="1.5" aria-hidden="true" class="c"></svg></span>',
            )
            const close = mount(BIcon, { props: { icon: 'close', both: true } })
            expect(close.get('svg').attributes('data-icon')).toBe('XIcon')
        })

        it('hides a component from assistive technology, whatever the component does', () => {
            const Shown = defineComponent({ render: () => h('svg', { 'aria-hidden': 'false' }) })
            config.icons = componentIcons({ home: Shown })
            expect(
                mount(BIcon, { props: { icon: 'home' } })
                    .get('svg')
                    .attributes('aria-hidden'),
            ).toBe('true')
        })

        it('renders a symbol of a sprite', () => {
            config.icons = ({ name }) => ({ use: `/icons.svg#${name}`, stroke: true })
            expectHtml(
                htmlOf({ icon: 'home' }),
                '<span class="icon has-adapter-icon has-stroke-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><use href="/icons.svg#home"></use></svg></span>',
            )
        })

        it('renders the classes and the text of a font', () => {
            config.icons = ({ name }) => ({ class: 'material-symbols-outlined', text: name })
            expectHtml(
                htmlOf({ icon: 'home' }),
                '<span class="icon has-adapter-icon"><i class="material-symbols-outlined" aria-hidden="true">home</i></span>',
            )
        })

        it('never renders text of an adapter as HTML', () => {
            const html = '<img src=x onerror=alert(1)>'
            config.icons = [
                ({ name }) => (name === 'font' ? { class: html, text: html } : null),
                ({ name }) => (name === 'path' ? { path: html, viewBox: html } : null),
                ({ name }) => ({ use: `${html}#${name}` }),
            ]
            for (const icon of ['font', 'path', 'sprite']) {
                const wrapper = mount(BIcon, { props: { icon } })
                expect(wrapper.find('img').exists()).toBe(false)
            }
        })
    })

    describe('an adapter with a mistake', () => {
        const fontIcon = '<span class="icon"><i class="mdi mdi-home mdi-24px"></i></span>'

        it('is passed over if it is an empty place in the list', () => {
            const none: IconAdapter | false = false
            config.icons = [none, null, undefined, pathIcons(paths)] as IconAdapter[]
            expect(
                mount(BIcon, { props: { icon: 'home' } })
                    .find('path')
                    .exists(),
            ).toBe(true)
        })

        it.each([
            ['a component that its map does not have', { component: undefined }],
            ['a path that its map does not have', { path: undefined }],
            ['an empty address of a symbol', { use: '' }],
            ['an empty object', {}],
            ['a string', 'home'],
            ['true', true],
        ])('counts as no answer if it answers with %s', (_name, answer) => {
            config.icons = [(() => answer) as unknown as IconAdapter]
            expectHtml(htmlOf({ icon: 'home' }), fontIcon)
        })

        it('gets no path from buefyIcons for a meaning that does not exist', () => {
            config.icons = buefyIcons
            for (const meaning of ['nope', 'constructor', 'toString', '__proto__']) {
                const wrapper = mount(BIcon, { props: { meaning: meaning as 'close' } })
                expect(wrapper.find('svg').exists()).toBe(false)
            }
        })
    })

    describe('several adapters', () => {
        it('asks them in order, and then the icon pack', () => {
            config.icons = [
                // one icon replaced
                ({ meaning }) => (meaning === 'previous' ? { path: 'M9,9' } : null),
                componentIcons({ home: HomeIcon, previous: ChevronLeftIcon }),
                pathIcons({ home: 'never', star: 'M7,7' }),
            ]
            const previous = mount(BIcon, { props: { icon: 'chevron-left', both: true } })
            expect(previous.get('path').attributes('d')).toBe('M9,9')
            const home = mount(BIcon, { props: { icon: 'home' } })
            expect(home.get('svg').attributes('data-icon')).toBe('HomeIcon')
            expect(
                mount(BIcon, { props: { icon: 'star' } })
                    .get('path')
                    .attributes('d'),
            ).toBe('M7,7')
            expectHtml(
                htmlOf({ icon: 'rocket' }),
                '<span class="icon"><i class="mdi mdi-rocket mdi-24px"></i></span>',
            )
        })

        it('lets an adapter answer only for its pack', () => {
            const lucide = componentIcons({ home: HomeIcon })
            config.icons = (request) => (request.pack === 'lucide' ? lucide(request) : null)
            const wrapper = mount(BIcon, { props: { icon: 'home', pack: 'lucide' } })
            expect(wrapper.get('svg').attributes('data-icon')).toBe('HomeIcon')
            expect(
                mount(BIcon, { props: { icon: 'home' } })
                    .find('i')
                    .exists(),
            ).toBe(true)
        })

        it('prefers the name that the app chose to the meaning', () => {
            config.icons = pathIcons(paths)
            const chosen = mount(BPagination, {
                props: { total: 100, modelValue: 2, iconPrev: 'arrow-left' },
            })
            expect(
                chosen
                    .get(`${part('pagination.button', 'direction:previous')} path`)
                    .attributes('d'),
            ).toBe('M5,5H6')
        })

        it('follows a ref that the adapter reads', async () => {
            const source = shallowRef<IconAdapter>(pathIcons(paths))
            config.icons = (request) => source.value(request)
            const wrapper = mount(BIcon, { props: { icon: 'home' } })
            expect(wrapper.find('path').exists()).toBe(true)
            source.value = componentIcons({ home: HomeIcon })
            await nextTick()
            expect(wrapper.get('svg').attributes('data-icon')).toBe('HomeIcon')
            source.value = () => null
            await nextTick()
            expect(wrapper.get('i').classes()).toContain('mdi-home')
        })
    })

    describe('the components of Buefy', () => {
        it('get their icons from an adapter without an icon font', () => {
            config.icons = buefyIcons
            const pagination = mount(BPagination, { props: { total: 100, modelValue: 2 } })
            expect(pagination.findAll('svg')).toHaveLength(2)
            expect(pagination.find('i').exists()).toBe(false)

            const number = mount(BNumberinput)
            expect(number.findAll('svg')).toHaveLength(2)
            expect(number.find('i').exists()).toBe(false)

            const password = mount(BInput, { props: { type: 'password', passwordReveal: true } })
            expect(password.findAll('svg')).toHaveLength(1)

            const table = mount(BTable, {
                props: {
                    data: [{ id: 1 }],
                    columns: [{ field: 'id', label: 'ID', sortable: true }],
                },
            })
            expect(table.find(`th ${part('table.sort-icon')} svg`).exists()).toBe(true)
            expect(table.find('th i').exists()).toBe(false)
        })

        it('get the stars of Rate and the icons of ThemeSwitcher from an adapter', () => {
            config.icons = [componentIcons({ star: XIcon, dropdown: HomeIcon }), buefyIcons]
            const rate = mount(BRate, { props: { max: 3 } })
            expect(rate.findAll('svg[data-icon="XIcon"]')).toHaveLength(3)
            expect(rate.find('i').exists()).toBe(false)
            // a star that the app chose stays with the icon pack
            const hearts = mount(BRate, { props: { max: 3, icon: 'heart' } })
            expect(hearts.findAll('i.mdi-heart')).toHaveLength(3)

            const switcher = mount(BThemeSwitcher, { props: { variant: 'dropdown' } })
            expect(switcher.find('svg[data-icon="HomeIcon"]').exists()).toBe(true)
        })

        it('keep an icon that the app chose', () => {
            config.icons = buefyIcons
            const wrapper = mount(BInput, { props: { icon: 'account', iconRight: 'magnify' } })
            expect(wrapper.find('svg').exists()).toBe(false)
            expect(wrapper.findAll('i')).toHaveLength(2)
        })
    })

    it('renders the same on a server', async () => {
        config.icons = [componentIcons({ home: HomeIcon }), buefyIcons]
        const App = defineComponent({
            render: () => [
                h(BIcon, { icon: 'home' }),
                h(BIcon, { icon: 'close', both: true }),
                h(BIcon, { icon: 'rocket' }),
            ],
        })
        const html = await renderToString(createSSRApp(App))
        const client = mount(App).html().replace(/\n\s*/g, '')
        expect(html.split(/<!--[[\]]-->/).join('')).toBe(client)
    })
})
