import { enableAutoUnmount, flushPromises, mount, shallowMount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, h, nextTick, ref, watch } from 'vue'
import { renderToString } from 'vue/server-renderer'

import config from '@utils/config'
import type { Theme } from './themeState'

type ThemeSwitchComponent = typeof import('./ThemeSwitch.vue').default

let ThemeSwitch: ThemeSwitchComponent
let stored: Map<string, string>

const root = document.documentElement
const shown = () => root.getAttribute('data-theme')

type Wrapper = ReturnType<typeof mount<ThemeSwitchComponent>>
const inputs = (wrapper: Wrapper) => wrapper.findAll<HTMLInputElement>('input')
const checked = (wrapper: Wrapper) =>
    inputs(wrapper)
        .filter((input) => input.element.checked)
        .map((input) => input.element.value)
const choose = (wrapper: Wrapper, theme: Theme) => wrapper.get(`[value="${theme}"]`).setValue()

function blockStorage() {
    const blocked = () => {
        throw new DOMException('blocked', 'SecurityError')
    }
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked, removeItem: blocked })
}

/** Mounts a switcher with `v-model` on a ref. */
async function mountWithModel(initial: Theme, props = {}) {
    const model = ref<Theme>(initial)
    const wrapper = mount(ThemeSwitch, {
        props: {
            modelValue: initial,
            'onUpdate:modelValue': (value: Theme) => void (model.value = value),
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
    ThemeSwitch = (await import('./ThemeSwitch.vue')).default
    stored = new Map()
    // Not every supported Node version gives jsdom a working `localStorage`
    vi.stubGlobal('localStorage', {
        getItem: (key: string) => stored.get(key) ?? null,
        setItem: (key: string, value: string) => void stored.set(key, value),
        removeItem: (key: string) => void stored.delete(key),
    })
    root.removeAttribute('data-theme')
})

afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
})

describe('BThemeSwitch', () => {
    it('render correctly', async () => {
        const wrapper = shallowMount(ThemeSwitch)
        await nextTick()
        expect(wrapper.vm.$options.name).toBe('BThemeSwitch')
        expect(wrapper.html()).toMatchSnapshot()
    })

    describe('choices', () => {
        it('matches the system by default, without touching the page', async () => {
            const wrapper = mount(ThemeSwitch)
            await nextTick()
            expect(checked(wrapper)).toEqual(['system'])
            expect(shown()).toBeNull()
            expect(stored.size).toBe(0)
            expect(wrapper.emitted()).toEqual({})
        })

        it.each(['light', 'dark'] as const)('applies and stores %s', async (theme) => {
            const wrapper = mount(ThemeSwitch)
            await choose(wrapper, theme)
            expect(checked(wrapper)).toEqual([theme])
            expect(shown()).toBe(theme)
            expect([...stored]).toEqual([['theme', theme]])
            expect(wrapper.emitted('update:modelValue')).toEqual([[theme]])
            expect(wrapper.emitted('change')).toEqual([[theme]])
        })

        it('removes the key and `data-theme` for Match system', async () => {
            stored.set('theme', 'dark')
            const wrapper = mount(ThemeSwitch)
            await nextTick()
            expect(shown()).toBe('dark')
            await choose(wrapper, 'system')
            expect(checked(wrapper)).toEqual(['system'])
            expect(root.hasAttribute('data-theme')).toBe(false)
            expect(stored.has('theme')).toBe(false)
        })

        it('leaves a theme that the app has set alone until something is chosen', async () => {
            root.setAttribute('data-theme', 'dark')
            const wrapper = mount(ThemeSwitch)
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
            const seen: Theme[] = []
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
            const wrapper = mount(ThemeSwitch, { props: { storageKey: 'my-theme' } })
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
            const wrapper = mount(ThemeSwitch)
            await nextTick()
            expect(checked(wrapper)).toEqual(['system'])
            expect(shown()).toBeNull()
        })

        it('keeps the choice for the next page when it is blocked', async () => {
            blockStorage()
            const first = mount(ThemeSwitch)
            await choose(first, 'dark')
            first.unmount()
            const second = mount(ThemeSwitch)
            await nextTick()
            expect(checked(second)).toEqual(['dark'])
            await choose(second, 'system')
            expect(shown()).toBeNull()
        })

        it('does not bring back a choice that was cleared from storage', async () => {
            const first = mount(ThemeSwitch)
            await choose(first, 'dark')
            first.unmount()
            stored.clear()
            const second = mount(ThemeSwitch)
            await nextTick()
            expect(checked(second)).toEqual(['system'])
            expect(shown()).toBeNull()
        })
    })

    describe('several switchers', () => {
        it('stay in sync, and only the used one emits `change`', async () => {
            const first = mount(ThemeSwitch)
            const second = mount(ThemeSwitch, { props: { storageKey: '' } })
            await choose(first, 'dark')
            expect([checked(first), checked(second)]).toEqual([['dark'], ['dark']])
            expect(second.emitted('update:modelValue')).toEqual([['dark']])
            expect(second.emitted('change')).toBeUndefined()
        })

        it('share the current choice with one that is added later', async () => {
            const first = mount(ThemeSwitch)
            await choose(first, 'dark')
            const { wrapper, model } = await mountWithModel('light', { storageKey: '' })
            expect(model.value).toBe('dark')
            expect([checked(first), checked(wrapper)]).toEqual([['dark'], ['dark']])
            expect(shown()).toBe('dark')
        })

        it('have separate radio groups', async () => {
            const wrappers = [mount(ThemeSwitch), mount(ThemeSwitch)]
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
        const wrapper = mount(ThemeSwitch)
        await choose(wrapper, 'dark')
        wrapper.unmount()
        expect(shown()).toBe('dark')
        expect(stored.get('theme')).toBe('dark')
    })

    it('does nothing when unmounted in the flush that rendered it', async () => {
        stored.set('theme', 'dark')
        const show = ref(false)
        const hide = () => void (show.value = false)
        mount(() => (show.value ? h(ThemeSwitch, { onVnodeBeforeMount: hide }) : null))
        show.value = true
        await flushPromises()
        expect(shown()).toBeNull()

        // A leftover count would stop the next switcher from reading storage
        const wrapper = mount(ThemeSwitch)
        await nextTick()
        expect(checked(wrapper)).toEqual(['dark'])
    })

    describe('accessibility', () => {
        it('is a labelled group of native radio inputs', async () => {
            const wrapper = mount(ThemeSwitch)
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
            const original = config.defaultThemeSwitchDarkLabel
            // `config` of the freshly loaded component, not the imported one
            return import('../../utils/config').then(({ default: fresh }) => {
                fresh.defaultThemeSwitchDarkLabel = 'Dunkel'
                const wrapper = mount(ThemeSwitch, {
                    props: { label: 'Farbschema', lightLabel: 'Hell' },
                })
                expect(wrapper.attributes('aria-label')).toBe('Farbschema')
                expect(inputs(wrapper).map((input) => input.attributes('aria-label'))).toEqual([
                    'Hell',
                    'Dunkel',
                    'Match system theme',
                ])
                expect(config.defaultThemeSwitchDarkLabel).toBe(original)
            })
        })

        it('can be disabled', async () => {
            const wrapper = mount(ThemeSwitch, { props: { disabled: true } })
            expect(wrapper.classes()).toContain('is-disabled')
            expect(inputs(wrapper).every((input) => input.element.disabled)).toBe(true)
            await wrapper.setProps({ disabled: false })
            expect(inputs(wrapper).some((input) => input.element.disabled)).toBe(false)
        })

        // jsdom has no arrow key support: browsers move within inputs of one name
        it('can get focus on the selected option', async () => {
            stored.set('theme', 'dark')
            const wrapper = mount(ThemeSwitch, { attachTo: document.body })
            await nextTick()
            const input = wrapper.get<HTMLInputElement>('input:checked').element
            input.focus()
            expect(document.activeElement).toBe(input)
            expect(input.value).toBe('dark')
        })
    })

    it('is not part of the data of a surrounding form', async () => {
        const form = mount(() => h('form', [h(ThemeSwitch)]), {
            attachTo: document.body,
        })
        await form.get('[value="dark"]').setValue()
        expect([...new FormData(form.element as HTMLFormElement)]).toEqual([])
    })

    it('uses inline icons unless custom ones are given', () => {
        const wrapper = mount(ThemeSwitch, {
            props: { darkIcon: 'moon', iconPack: 'fas', size: 'is-large' },
        })
        const icons = wrapper.findAll('.b-theme-switch-icon')
        expect(icons.map((icon) => icon.find('svg').exists())).toEqual([true, false, true])
        expect(icons[1].get('i').classes()).toEqual(['fas', 'fa-moon'])
        expect(wrapper.classes()).toContain('is-large')
    })

    describe('server rendering', () => {
        it('hydrates without a mismatch, then restores the stored choice', async () => {
            stored.set('theme', 'dark')
            const html = await renderToString(createSSRApp(ThemeSwitch))
            expect(html).toMatch(/value="system"[^>]*checked|checked[^>]*value="system"/)
            expect(shown()).toBeNull()

            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
            const error = vi.spyOn(console, 'error').mockImplementation(() => {})
            const container = document.createElement('div')
            container.innerHTML = html
            document.body.append(container)
            const app = createSSRApp(ThemeSwitch)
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
