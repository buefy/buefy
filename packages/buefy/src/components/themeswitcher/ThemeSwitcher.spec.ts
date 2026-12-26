import { enableAutoUnmount, flushPromises, mount, shallowMount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, h, nextTick, ref, watch } from 'vue'
import { renderToString } from 'vue/server-renderer'

import config from '@utils/config'

type ThemeSwitcherComponent = typeof import('./ThemeSwitcher.vue').default

let ThemeSwitcher: ThemeSwitcherComponent
let stored: Map<string, string>

const root = document.documentElement
let isOsDark = false
let osListeners: Set<() => void>

function setOs(theme: 'light' | 'dark') {
    isOsDark = theme === 'dark'
    osListeners.forEach((listener) => listener())
}

const shown = () => root.getAttribute('data-theme')

type Wrapper = ReturnType<typeof mount<ThemeSwitcherComponent>>
const inputs = (wrapper: Wrapper) => wrapper.findAll<HTMLInputElement>('input')
const checked = (wrapper: Wrapper) =>
    inputs(wrapper)
        .filter((input) => input.element.checked)
        .map((input) => input.element.value)
const choose = (wrapper: Wrapper, theme: string) => wrapper.get(`[value="${theme}"]`).setValue()

function blockStorage() {
    const blocked = () => {
        throw new DOMException('blocked', 'SecurityError')
    }
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked, removeItem: blocked })
}

/** Mounts a switcher with `v-model` on a ref. */
async function mountWithModel(initial: string, props = {}) {
    const model = ref<string>(initial)
    const wrapper = mount(ThemeSwitcher, {
        props: {
            modelValue: initial,
            'onUpdate:modelValue': (value: string) => void (model.value = value),
            ...props,
        },
    })
    watch(model, (modelValue) => void wrapper.setProps({ modelValue }), { immediate: true })
    await nextTick()
    return { model, wrapper }
}

enableAutoUnmount(afterEach)

beforeEach(async () => {
    // The choice lives in the module, so load a new one, as a new page would
    vi.resetModules()
    ThemeSwitcher = (await import('./ThemeSwitcher.vue')).default
    stored = new Map()
    // Not every supported Node version gives jsdom a working `localStorage`
    vi.stubGlobal('localStorage', {
        getItem: (key: string) => stored.get(key) ?? null,
        setItem: (key: string, value: string) => void stored.set(key, value),
        removeItem: (key: string) => void stored.delete(key),
    })
    isOsDark = false
    osListeners = new Set()
    vi.stubGlobal('matchMedia', () => ({
        get matches() {
            return isOsDark
        },
        addEventListener: (_: string, listener: () => void) => osListeners.add(listener),
        removeEventListener: (_: string, listener: () => void) => osListeners.delete(listener),
    }))
    root.removeAttribute('data-theme')
})

afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
})

describe('BThemeSwitcher', () => {
    it('render correctly', async () => {
        // The icons are part of the snapshot
        const wrapper = shallowMount(ThemeSwitcher, {
            global: { stubs: { ThemeSwitcherIcon: false } },
        })
        await nextTick()
        expect(wrapper.vm.$options.name).toBe('BThemeSwitcher')
        expect(wrapper.html()).toMatchSnapshot()
    })

    describe('choices', () => {
        it('matches the system by default, without touching the page', async () => {
            const wrapper = mount(ThemeSwitcher)
            await nextTick()
            expect(checked(wrapper)).toEqual(['system'])
            expect(shown()).toBeNull()
            expect(stored.size).toBe(0)
            expect(wrapper.emitted()).toEqual({})
        })

        it.each(['light', 'dark'] as const)('applies and stores %s', async (theme) => {
            const wrapper = mount(ThemeSwitcher)
            await choose(wrapper, theme)
            expect(checked(wrapper)).toEqual([theme])
            expect(shown()).toBe(theme)
            expect([...stored]).toEqual([['theme', theme]])
            expect(wrapper.emitted('update:modelValue')).toEqual([[theme]])
            expect(wrapper.emitted('change')).toEqual([[theme]])
        })

        it('removes the key and `data-theme` for Match system', async () => {
            stored.set('theme', 'dark')
            const wrapper = mount(ThemeSwitcher)
            await nextTick()
            expect(shown()).toBe('dark')
            await choose(wrapper, 'system')
            expect(checked(wrapper)).toEqual(['system'])
            expect(root.hasAttribute('data-theme')).toBe(false)
            expect(stored.has('theme')).toBe(false)
        })

        it('leaves a theme that the app has set alone until something is chosen', async () => {
            root.setAttribute('data-theme', 'dark')
            const wrapper = mount(ThemeSwitcher)
            await nextTick()
            expect(shown()).toBe('dark')
            await choose(wrapper, 'light')
            await choose(wrapper, 'system')
            expect(shown()).toBeNull()
        })
    })

    describe('v-model', () => {
        it('applies the value on load, without storing it or emitting', async () => {
            const { wrapper } = await mountWithModel('dark')
            expect(checked(wrapper)).toEqual(['dark'])
            expect(shown()).toBe('dark')
            expect(stored.size).toBe(0)
            expect(wrapper.emitted()).toEqual({})
        })

        it('is updated before `change` is emitted', async () => {
            const seen: string[] = []
            const { wrapper, model } = await mountWithModel('system', {
                onChange: () => seen.push(model.value),
            })
            await choose(wrapper, 'dark')
            expect(seen).toEqual(['dark'])
        })

        it('lets the stored choice win on load', async () => {
            stored.set('theme', 'dark')
            const { wrapper, model } = await mountWithModel('light')
            expect(model.value).toBe('dark')
            expect(checked(wrapper)).toEqual(['dark'])
            expect(shown()).toBe('dark')
            expect(wrapper.emitted('update:modelValue')).toEqual([['dark']])
            expect(wrapper.emitted('change')).toBeUndefined()
        })

        it('applies and stores later changes by the app', async () => {
            stored.set('theme', 'dark')
            const { wrapper, model } = await mountWithModel('system')
            model.value = 'light'
            await flushPromises()
            expect(checked(wrapper)).toEqual(['light'])
            expect(shown()).toBe('light')
            expect(stored.get('theme')).toBe('light')
            model.value = 'system'
            await flushPromises()
            expect(shown()).toBeNull()
            expect(stored.has('theme')).toBe(false)
            expect(wrapper.emitted('change')).toBeUndefined()
        })
    })

    describe('storage', () => {
        it('uses the given key', async () => {
            stored.set('theme', 'light')
            stored.set('my-theme', 'dark')
            const wrapper = mount(ThemeSwitcher, { props: { storageKey: 'my-theme' } })
            await nextTick()
            expect(checked(wrapper)).toEqual(['dark'])
            await choose(wrapper, 'system')
            expect([...stored]).toEqual([['theme', 'light']])
        })

        it('is not used with an empty key', async () => {
            stored.set('theme', 'light')
            stored.set('', 'light')
            const { wrapper } = await mountWithModel('dark', { storageKey: '' })
            expect(checked(wrapper)).toEqual(['dark'])
            await choose(wrapper, 'system')
            expect(stored.size).toBe(2)
        })

        it.each(['purple', 'system', ''])('treats a stored "%s" as system', async (value) => {
            stored.set('theme', value)
            const wrapper = mount(ThemeSwitcher)
            await nextTick()
            expect(checked(wrapper)).toEqual(['system'])
            expect(shown()).toBeNull()
        })

        it('keeps the choice for the next page when it is blocked', async () => {
            blockStorage()
            const first = mount(ThemeSwitcher)
            await choose(first, 'dark')
            first.unmount()
            const second = mount(ThemeSwitcher)
            await nextTick()
            expect(checked(second)).toEqual(['dark'])
            await choose(second, 'system')
            expect(shown()).toBeNull()
        })

        it('does not bring back a choice that was cleared from storage', async () => {
            const first = mount(ThemeSwitcher)
            await choose(first, 'dark')
            first.unmount()
            stored.clear()
            const second = mount(ThemeSwitcher)
            await nextTick()
            expect(checked(second)).toEqual(['system'])
            expect(shown()).toBeNull()
        })
    })

    describe('several switchers', () => {
        it('stay in sync, and only the used one emits `change`', async () => {
            const first = mount(ThemeSwitcher)
            const second = mount(ThemeSwitcher, { props: { storageKey: '' } })
            await choose(first, 'dark')
            expect([checked(first), checked(second)]).toEqual([['dark'], ['dark']])
            expect(second.emitted('update:modelValue')).toEqual([['dark']])
            expect(second.emitted('change')).toBeUndefined()
        })

        it('share the current choice with one that is added later', async () => {
            const first = mount(ThemeSwitcher)
            await choose(first, 'dark')
            const { wrapper, model } = await mountWithModel('light', { storageKey: '' })
            expect(model.value).toBe('dark')
            expect([checked(first), checked(wrapper)]).toEqual([['dark'], ['dark']])
            expect(shown()).toBe('dark')
        })

        it('have separate radio groups', async () => {
            const wrappers = [mount(ThemeSwitcher), mount(ThemeSwitcher)]
            await nextTick()
            const groups = wrappers.map((wrapper) => [
                ...new Set(inputs(wrapper).map((input) => input.element.name)),
            ])
            expect(groups.map((group) => group.length)).toEqual([1, 1])
            expect(groups[0][0]).toBeTruthy()
            expect(groups[0]).not.toEqual(groups[1])
        })
    })

    it('keeps the theme of the page when unmounted', async () => {
        const wrapper = mount(ThemeSwitcher)
        await choose(wrapper, 'dark')
        wrapper.unmount()
        expect(shown()).toBe('dark')
        expect(stored.get('theme')).toBe('dark')
    })

    it('does nothing when unmounted in the flush that rendered it', async () => {
        stored.set('theme', 'dark')
        const show = ref(false)
        const hide = () => void (show.value = false)
        mount(() => (show.value ? h(ThemeSwitcher, { onVnodeBeforeMount: hide }) : null))
        show.value = true
        await flushPromises()
        expect(shown()).toBeNull()

        // A leftover count would stop the next switcher from reading storage
        const wrapper = mount(ThemeSwitcher)
        await nextTick()
        expect(checked(wrapper)).toEqual(['dark'])
    })

    describe('accessibility', () => {
        it('is a labelled group of native radio inputs', async () => {
            const wrapper = mount(ThemeSwitcher)
            expect(wrapper.attributes()).toMatchObject({
                role: 'radiogroup',
                'aria-label': 'Color theme',
            })
            const attributes = inputs(wrapper).map((input) => input.attributes())
            expect(attributes.map((a) => a.type)).toEqual(['radio', 'radio', 'radio'])
            const labels = ['Light theme', 'Dark theme', 'Match system theme']
            expect(attributes.map((a) => a['aria-label'])).toEqual(labels)
            expect(attributes.map((a) => a.title)).toEqual(labels)
        })

        it('takes labels from the props, and else from the config', () => {
            const original = config.defaultThemeSwitcherDarkLabel
            // `config` of the freshly loaded component, not the imported one
            return import('../../utils/config').then(({ default: fresh }) => {
                fresh.defaultThemeSwitcherDarkLabel = 'Oscuro'
                const wrapper = mount(ThemeSwitcher, {
                    props: {
                        label: 'Tema de color',
                        themes: [{ value: 'light', label: 'Claro' }, 'dark', 'system'],
                    },
                })
                expect(wrapper.attributes('aria-label')).toBe('Tema de color')
                expect(inputs(wrapper).map((input) => input.attributes('aria-label'))).toEqual([
                    'Claro',
                    'Oscuro',
                    'Match system theme',
                ])
                expect(config.defaultThemeSwitcherDarkLabel).toBe(original)
            })
        })

        it('can be disabled', async () => {
            const wrapper = mount(ThemeSwitcher, { props: { disabled: true } })
            expect(wrapper.classes()).toContain('is-disabled')
            expect(inputs(wrapper).every((input) => input.element.disabled)).toBe(true)
            await wrapper.setProps({ disabled: false })
            expect(inputs(wrapper).some((input) => input.element.disabled)).toBe(false)
        })

        // jsdom has no arrow key support: browsers move within inputs of one name
        it('can get focus on the selected option', async () => {
            stored.set('theme', 'dark')
            const wrapper = mount(ThemeSwitcher, { attachTo: document.body })
            await nextTick()
            const input = wrapper.get<HTMLInputElement>('input:checked').element
            input.focus()
            expect(document.activeElement).toBe(input)
            expect(input.value).toBe('dark')
        })
    })

    it('is not part of the data of a surrounding form', async () => {
        const form = mount(() => h('form', [h(ThemeSwitcher)]), {
            attachTo: document.body,
        })
        await form.get('[value="dark"]').setValue()
        expect([...new FormData(form.element as HTMLFormElement)]).toEqual([])
    })

    it('uses inline icons unless custom ones are given', () => {
        const wrapper = mount(ThemeSwitcher, {
            props: {
                themes: ['light', { value: 'dark', icon: 'moon' }, 'system'],
                iconPack: 'fas',
                size: 'is-large',
            },
        })
        const icons = wrapper.findAll('.b-theme-switcher-icon')
        expect(icons.map((icon) => icon.find('svg').exists())).toEqual([true, false, true])
        expect(icons[1].get('i').classes()).toEqual(['fas', 'fa-moon'])
        expect(wrapper.classes()).toContain('is-large')
    })

    describe('icons of another pack', () => {
        const variants = ['icons', 'toggle', 'swap', 'buttons', 'radio', 'dropdown'] as const
        const themes = ['light', 'dark', 'ocean', 'system']
        const freshConfig = async () => (await import('../../utils/config')).default

        it.each(variants)('%s shows icon aliases of a pack', async (variant) => {
            const fresh = await freshConfig()
            const css = (icon: string) => ({ type: 'css', pack: 'fas', icon }) as const
            fresh.iconAliases = {
                themeLight: css('sun'),
                themeDark: css('moon'),
                themeSystem: css('desktop'),
                themeCustom: css('palette'),
                menuDown: css('angle-down'),
            }
            const wrapper = mount(ThemeSwitcher, { props: { variant, themes } })
            await nextTick()
            expect(wrapper.find('svg').exists()).toBe(false)
            const shownIcons = wrapper.findAll('.icon > i').map((icon) => icon.classes())
            const all = ['sun', 'moon', 'palette', 'desktop'].map((icon) => ['fas', `fa-${icon}`])
            expect(shownIcons).toEqual(
                {
                    icons: all,
                    toggle: all.slice(0, 2),
                    swap: all.slice(0, 1),
                    buttons: all,
                    radio: all,
                    dropdown: [all[3], ['fas', 'fa-angle-down'], ...all],
                }[variant],
            )
        })

        it.each(variants)('%s shows the icon slot instead, for every theme', async (variant) => {
            const wrapper = mount(ThemeSwitcher, {
                props: { variant, themes: ['light', { value: 'ocean', label: 'Ocean' }, 'system'] },
                slots: {
                    icon: `<template #icon="{ value, label }"><b>{{ value }}:{{ label }}</b></template>`,
                },
            })
            await nextTick()
            const own = wrapper.findAll('.icon').filter((icon) => icon.find('b').exists())
            const all = ['light:Light theme', 'ocean:Ocean', 'system:Match system theme']
            expect(own.map((icon) => icon.text())).toEqual(
                {
                    icons: all,
                    toggle: all.slice(0, 2),
                    swap: all.slice(0, 1),
                    buttons: all,
                    radio: all,
                    dropdown: [all[2], ...all],
                }[variant],
            )
            // In the box of an icon, and not read out next to the label
            expect(own.every((icon) => icon.classes('is-small'))).toBe(true)
            expect(own.every((icon) => icon.attributes('aria-hidden') === 'true')).toBe(true)
            // Only the caret of the dropdown is left
            expect(wrapper.findAll('svg')).toHaveLength(variant === 'dropdown' ? 1 : 0)
            expect(wrapper.findAll('.b-theme-switcher-icon')).toHaveLength(
                variant === 'icons' ? 3 : 0,
            )
        })

        it('takes the themes of the whole app from the config', async () => {
            const fresh = await freshConfig()
            fresh.defaultIconPack = 'fas'
            fresh.defaultThemeSwitcherThemes = [
                'light',
                { value: 'ocean', label: 'Ocean', icon: 'water' },
                { value: 'night', label: 'Night', icon: 'star', iconPack: 'mdi' },
            ]
            const wrapper = mount(ThemeSwitcher)
            await nextTick()
            expect(inputs(wrapper).map((input) => input.attributes('aria-label'))).toEqual([
                'Light theme',
                'Ocean',
                'Night',
            ])
            expect(wrapper.findAll('.icon > i').map((icon) => icon.classes())).toEqual([
                ['fas', 'fa-water'],
                ['mdi', 'mdi-star'],
            ])
            await choose(wrapper, 'night')
            expect(shown()).toBe('night')
            // The prop still wins
            const other = mount(ThemeSwitcher, { props: { themes: ['dark', 'system'] } })
            expect(inputs(other).map((input) => input.element.value)).toEqual(['dark', 'system'])
            expect(config.defaultThemeSwitcherThemes).toEqual(['light', 'dark', 'system'])
        })
    })

    describe('custom themes', () => {
        const themes = ['light', { value: 'ocean', label: 'Ocean' }, 'forest', 'system']

        it('are applied, stored and restored by name', async () => {
            const first = mount(ThemeSwitcher, { props: { themes } })
            await choose(first, 'ocean')
            expect(shown()).toBe('ocean')
            expect(stored.get('theme')).toBe('ocean')
            first.unmount()
            root.removeAttribute('data-theme')

            const second = mount(ThemeSwitcher, { props: { themes } })
            await nextTick()
            expect(checked(second)).toEqual(['ocean'])
            expect(shown()).toBe('ocean')
        })

        it('are named by their label, and else by their value', () => {
            const wrapper = mount(ThemeSwitcher, { props: { themes } })
            expect(inputs(wrapper).map((input) => input.attributes('aria-label'))).toEqual([
                'Light theme',
                'Ocean',
                'forest',
                'Match system theme',
            ])
        })

        it('work with v-model, which ignores unknown names', async () => {
            const { wrapper, model } = await mountWithModel('ocean', { themes })
            expect(shown()).toBe('ocean')
            model.value = 'purple'
            await flushPromises()
            expect(shown()).toBe('ocean')
            expect(checked(wrapper)).toEqual(['ocean'])
        })

        it('are restored by a later switch if the first one does not list them', async () => {
            stored.set('theme', 'ocean')
            const first = mount(ThemeSwitcher)
            await nextTick()
            expect(shown()).toBeNull()
            const second = mount(ThemeSwitcher, { props: { themes } })
            await nextTick()
            expect(checked(second)).toEqual(['ocean'])
            expect(checked(first)).toEqual([])
            expect(shown()).toBe('ocean')
        })

        it('do not come back after another choice', async () => {
            stored.set('theme', 'ocean')
            const first = mount(ThemeSwitcher)
            await choose(first, 'dark')
            await choose(first, 'system')
            stored.set('theme', 'ocean')
            mount(ThemeSwitcher, { props: { themes } })
            await nextTick()
            expect(shown()).toBeNull()
        })
    })

    describe('variants', () => {
        const variants = ['icons', 'toggle', 'swap', 'buttons', 'radio', 'dropdown'] as const
        type Variant = (typeof variants)[number]
        const mountVariant = async (variant: Variant, props = {}) => {
            const wrapper = mount(ThemeSwitcher, {
                props: { variant, ...props },
                attachTo: document.body,
            })
            await nextTick()
            return wrapper
        }
        /** Chooses the dark theme with the native control, as a user would. */
        const chooseDark = async (wrapper: Wrapper) => {
            const variant = wrapper.props('variant')
            if (variant === 'toggle') await wrapper.get('input').setValue(true)
            else if (variant === 'swap') await wrapper.get('button').trigger('click')
            else await choose(wrapper, 'dark')
        }

        it.each(variants)('%s renders correctly', async (variant) => {
            expect((await mountVariant(variant)).html()).toMatchSnapshot()
        })

        it.each(variants)('%s applies, stores and emits a choice once', async (variant) => {
            const wrapper = await mountVariant(variant)
            await chooseDark(wrapper)
            expect(shown()).toBe('dark')
            expect(stored.get('theme')).toBe('dark')
            expect(wrapper.emitted('update:modelValue')).toEqual([['dark']])
            expect(wrapper.emitted('change')).toEqual([['dark']])
        })

        it.each(variants)('%s can be disabled', async (variant) => {
            const wrapper = await mountVariant(variant, { disabled: true })
            const controls = wrapper.findAll<HTMLInputElement>('input, button')
            expect(controls.length).toBeGreaterThan(0)
            expect(controls.every((control) => control.element.disabled)).toBe(true)
        })

        it.each(variants)('%s stays out of the data of a form', async (variant) => {
            const themes = ref(['light', 'dark', 'system'])
            const form = mount(
                () => h('form', [h(ThemeSwitcher, { variant, themes: themes.value })]),
                {
                    attachTo: document.body,
                },
            )
            await flushPromises()
            const data = () => [...new FormData(form.element as HTMLFormElement)]
            expect(data()).toEqual([])
            themes.value = ['ocean', 'system']
            await flushPromises()
            expect(data()).toEqual([])
        })

        it.each(variants)('%s hydrates without a mismatch', async (variant) => {
            stored.set('theme', 'dark')
            isOsDark = true
            const container = document.createElement('div')
            container.innerHTML = await renderToString(createSSRApp(ThemeSwitcher, { variant }))
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
            const error = vi.spyOn(console, 'error').mockImplementation(() => {})
            const app = createSSRApp(ThemeSwitcher, { variant })
            app.mount(container)
            await flushPromises()
            expect(warn).not.toHaveBeenCalled()
            expect(error).not.toHaveBeenCalled()
            expect(shown()).toBe('dark')
            app.unmount()
        })

        it('stay in sync with each other', async () => {
            const wrappers = await Promise.all(variants.map((variant) => mountVariant(variant)))
            await chooseDark(wrappers[1])
            const [icons, toggle, swap, buttons, radio, dropdown] = wrappers
            for (const list of [icons, buttons, radio, dropdown]) {
                expect(checked(list)).toEqual(['dark'])
            }
            expect(toggle.get<HTMLInputElement>('input').element.checked).toBe(true)
            expect(swap.get('button').attributes('aria-pressed')).toBe('true')
            expect(dropdown.get('button').text()).toBe('Dark theme')
        })

        it.each(['toggle', 'swap'] as const)(
            '%s switches between the first two themes',
            async (variant) => {
                const wrapper = await mountVariant(variant, {
                    themes: ['system', 'ocean', 'forest', 'dark'],
                })
                const isOn = () =>
                    variant === 'toggle'
                        ? wrapper.get<HTMLInputElement>('input').element.checked
                        : wrapper.get('button').attributes('aria-pressed') === 'true'
                const use = () =>
                    variant === 'toggle'
                        ? wrapper.get('input').setValue(!isOn())
                        : wrapper.get('button').trigger('click')
                expect(isOn()).toBe(false)
                await use()
                expect([shown(), isOn()]).toEqual(['forest', true])
                await use()
                expect([shown(), isOn()]).toEqual(['ocean', false])
            },
        )

        it('toggle shows what the system uses until something is chosen', async () => {
            isOsDark = true
            const wrapper = await mountVariant('toggle')
            const input = wrapper.get<HTMLInputElement>('input')
            expect(input.element.checked).toBe(true)
            expect(shown()).toBeNull()
            setOs('light')
            await nextTick()
            expect(input.element.checked).toBe(false)
            await input.setValue(true)
            setOs('light')
            await nextTick()
            expect(input.element.checked).toBe(true)
            wrapper.unmount()
            expect(osListeners.size).toBe(0)
        })

        it.each(['toggle', 'swap', 'radio'] as const)(
            '%s works in a browser without matchMedia',
            async (variant) => {
                vi.stubGlobal('matchMedia', undefined)
                const wrapper = await mountVariant(variant, { themes: ['light', 'dark'] })
                // Nothing tells what the system uses, so light is shown
                const control = wrapper.get('input, button')
                expect(
                    variant === 'swap'
                        ? control.attributes('aria-pressed')
                        : String((control.element as HTMLInputElement).checked),
                ).toBe(variant === 'radio' ? 'true' : 'false')
                expect(shown()).toBeNull()
                await (variant === 'swap'
                    ? control.trigger('click')
                    : variant === 'toggle'
                      ? control.setValue(true)
                      : choose(wrapper, 'dark'))
                expect(shown()).toBe('dark')
                expect(stored.get('theme')).toBe('dark')
                expect(() => wrapper.unmount()).not.toThrow()
            },
        )

        it('toggle can use the system theme if there is no other', async () => {
            const wrapper = await mountVariant('toggle', { themes: ['system', 'ocean'] })
            await wrapper.get('input').setValue(true)
            expect(shown()).toBe('ocean')
            await wrapper.get('input').setValue(false)
            expect(shown()).toBeNull()
        })

        it('a list without the system theme shows what the system uses', async () => {
            isOsDark = true
            const wrapper = await mountVariant('radio', { themes: ['light', 'dark'] })
            expect(checked(wrapper)).toEqual(['dark'])
        })

        it('colors the default variant itself', async () => {
            const wrapper = await mountVariant('icons', { type: 'is-link', size: 'is-small' })
            expect(wrapper.classes()).toEqual(expect.arrayContaining(['is-link', 'is-small']))
        })

        it.each(['toggle', 'swap'] as const)('%s needs two themes', async (variant) => {
            // Vue warns about the short list
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
            const wrapper = await mountVariant(variant, { themes: ['light'] })
            expect(wrapper.find('input, button').exists()).toBe(false)
            expect(warn).toHaveBeenCalled()
            warn.mockRestore()
        })

        describe('dropdown', () => {
            it('passes the position on', async () => {
                const wrapper = await mountVariant('dropdown', { position: 'is-bottom-left' })
                expect(wrapper.get('.dropdown').classes()).toContain('is-bottom-left')
            })

            const isOpen = (wrapper: Wrapper) =>
                wrapper.get('button').attributes('aria-expanded') === 'true'
            const open = async (props = {}) => {
                const wrapper = await mountVariant('dropdown', props)
                await wrapper.get('button').trigger('click')
                await new Promise((resolve) => setTimeout(resolve))
                await flushPromises()
                expect(isOpen(wrapper)).toBe(true)
                return wrapper
            }
            const focused = () => document.activeElement as HTMLInputElement

            it('focuses the selected theme when it opens', async () => {
                await open()
                expect(focused().value).toBe('system')
            })

            it('shows the name of a theme that only another switch lists', async () => {
                const other = mount(ThemeSwitcher, { props: { themes: ['light', 'ocean'] } })
                await nextTick()
                await choose(other, 'ocean')
                const wrapper = await open()
                expect(wrapper.get('button').text()).toBe('ocean')
                expect(checked(wrapper)).toEqual([])
                // Nothing is selected, so the first theme gets the focus
                expect(focused().value).toBe('light')
            })

            it('stays open when the space around the options is clicked', async () => {
                const wrapper = await open()
                await wrapper.get('.b-theme-switcher-menu').trigger('click')
                await flushPromises()
                expect(isOpen(wrapper)).toBe(true)
            })

            it('stays open for arrow keys, and closes with Enter', async () => {
                const wrapper = await open()
                await wrapper.get('[value="light"]').trigger('click')
                expect(isOpen(wrapper)).toBe(true)
                await wrapper.get('[value="light"]').trigger('keydown', { key: 'Enter' })
                await flushPromises()
                expect(isOpen(wrapper)).toBe(false)
                expect(focused()).toBe(wrapper.get('button').element)
            })

            it('closes when an option is clicked or Escape is pressed', async () => {
                const wrapper = await open()
                await wrapper.get('.radio').trigger('click')
                await flushPromises()
                expect(isOpen(wrapper)).toBe(false)
                expect(focused()).toBe(wrapper.get('button').element)

                const second = await open()
                document.dispatchEvent(new KeyboardEvent('keyup', { key: 'Escape' }))
                await flushPromises()
                expect(isOpen(second)).toBe(false)
                expect(focused()).toBe(second.get('button').element)
            })

            it('closes without taking the focus back when it leaves', async () => {
                const wrapper = await open()
                const outside = document.createElement('button')
                document.body.append(outside)
                outside.focus()
                await flushPromises()
                expect(isOpen(wrapper)).toBe(false)
                expect(focused()).toBe(outside)
                outside.remove()
            })
        })
    })

    describe('default slot', () => {
        it('lets any component control the theme', async () => {
            const wrapper = mount(ThemeSwitcher, {
                props: { themes: ['light', 'ocean'] },
                slots: {
                    default: `<template #default="{ theme, setTheme, themes, disabled }">
                        <button :disabled="disabled" @click="setTheme('ocean')">{{ theme }}</button>
                        <i @click="setTheme('purple')">{{ themes.map((t) => t.label) }}</i>
                    </template>`,
                },
            })
            await nextTick()
            expect(wrapper.attributes()).toMatchObject({
                role: 'group',
                'aria-label': 'Color theme',
            })
            expect(wrapper.find('input').exists()).toBe(false)
            expect(wrapper.get('i').text()).toContain('Light theme')
            await wrapper.get('button').trigger('click')
            expect(wrapper.get('button').text()).toBe('ocean')
            expect(shown()).toBe('ocean')
            await wrapper.get('i').trigger('click')
            expect(shown()).toBe('ocean')
            expect(wrapper.emitted('change')).toEqual([['ocean']])
        })

        it('ignores choices while disabled', async () => {
            const wrapper = mount(ThemeSwitcher, {
                props: { disabled: true },
                slots: {
                    default: `<template #default="{ setTheme }">
                        <button @click="setTheme('dark')" />
                    </template>`,
                },
            })
            await nextTick()
            await wrapper.get('button').trigger('click')
            expect(shown()).toBeNull()
            expect(wrapper.emitted('change')).toBeUndefined()
        })
    })

    describe('server rendering', () => {
        it('hydrates without a mismatch, then restores the stored choice', async () => {
            stored.set('theme', 'dark')
            const html = await renderToString(createSSRApp(ThemeSwitcher))
            expect(html).toMatch(/value="system"[^>]*checked|checked[^>]*value="system"/)
            expect(shown()).toBeNull()

            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
            const error = vi.spyOn(console, 'error').mockImplementation(() => {})
            const container = document.createElement('div')
            container.innerHTML = html
            document.body.append(container)
            const app = createSSRApp(ThemeSwitcher)
            app.mount(container)
            await nextTick()
            expect(warn).not.toHaveBeenCalled()
            expect(error).not.toHaveBeenCalled()
            expect(container.querySelector<HTMLInputElement>('input:checked')!.value).toBe('dark')
            expect(shown()).toBe('dark')
            app.unmount()
            container.remove()
        })
    })
})
