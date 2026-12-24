import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'

// Not every supported Node version gives jsdom a working `localStorage`
const stored = new Map<string, string>()
const storage = {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => void stored.set(key, value),
    removeItem: (key: string) => void stored.delete(key),
}
const blocked = () => {
    throw new Error('blocked')
}

// jsdom has no `matchMedia`
let system: EventTarget & { matches: boolean }

function setSystemTheme(theme: 'light' | 'dark') {
    system.matches = theme === 'dark'
    system.dispatchEvent(new Event('change'))
}

/** Loads the site afresh, like opening a page: only what is stored carries over. */
async function openSite() {
    vi.resetModules()
    const { default: ThemeSwitcher } = await import('./ThemeSwitcher.vue')
    const { useTheme } = await import('@/composables/useTheme')
    const wrapper = mount(ThemeSwitcher, { attachTo: document.body })
    const get = (label: string) => wrapper.get<HTMLButtonElement>(`[aria-label="${label}"]`)
    return {
        wrapper,
        light: get('Light theme'),
        dark: get('Dark theme'),
        system: get('Match system theme'),
        isLight: useTheme().isLight,
        getChecked: () =>
            wrapper.findAll('[aria-checked="true"]').map((button) => button.attributes('title')),
    }
}

const getShownTheme = () => document.documentElement.getAttribute('data-theme')

enableAutoUnmount(afterEach)

// The first import compiles the whole library, which can take longer than a test may on a
// busy machine
beforeAll(async () => {
    vi.stubGlobal('matchMedia', () => new EventTarget())
    await import('./ThemeSwitcher.vue')
}, 60_000)

beforeEach(() => {
    stored.clear()
    system = Object.assign(new EventTarget(), { matches: false })
    vi.stubGlobal('localStorage', storage)
    vi.stubGlobal('matchMedia', () => system)
})

afterEach(() => {
    vi.unstubAllGlobals()
    document.documentElement.removeAttribute('data-theme')
})

describe('ThemeSwitcher', () => {
    it('is a named group of radio buttons', async () => {
        const { wrapper } = await openSite()

        expect(wrapper.attributes()).toMatchObject({
            role: 'radiogroup',
            'aria-label': 'Color theme',
        })
        const buttons = wrapper.findAll('button')
        expect(buttons.map((button) => button.attributes('title'))).toEqual([
            'Light theme',
            'Dark theme',
            'Match system theme',
        ])
        buttons.forEach((button) =>
            expect(button.attributes()).toMatchObject({ type: 'button', role: 'radio' }),
        )
    })

    it.each([
        ['light', true],
        ['dark', false],
    ] as const)('matches a %s system by default', async (theme, expected) => {
        system.matches = theme === 'dark'
        const { getChecked, isLight } = await openSite()

        expect(getChecked()).toEqual(['Match system theme'])
        expect(isLight.value).toBe(expected)
        expect(stored.size).toBe(0)
    })

    it('uses the stored choice instead of the system theme', async () => {
        stored.set('theme', 'light')
        system.matches = true
        const { getChecked, isLight } = await openSite()

        expect(getChecked()).toEqual(['Light theme'])
        expect(isLight.value).toBe(true)
    })

    it('matches the system when the stored value is unknown', async () => {
        stored.set('theme', 'system')
        const { getChecked } = await openSite()

        expect(getChecked()).toEqual(['Match system theme'])
    })

    it('stores and shows Light and Dark', async () => {
        const { dark, light, getChecked, isLight } = await openSite()

        await dark.trigger('click')
        expect(stored.get('theme')).toBe('dark')
        expect(getShownTheme()).toBe('dark')
        expect(isLight.value).toBe(false)
        expect(getChecked()).toEqual(['Dark theme'])

        await light.trigger('click')
        expect(stored.get('theme')).toBe('light')
        expect(getShownTheme()).toBe('light')
        expect(isLight.value).toBe(true)
        expect(getChecked()).toEqual(['Light theme'])
    })

    it('removes the stored choice with Match system', async () => {
        stored.set('theme', 'light')
        system.matches = true
        const { system: matchSystem, getChecked } = await openSite()

        await matchSystem.trigger('click')
        expect(stored.has('theme')).toBe(false)
        expect(getShownTheme()).toBe('dark')
        expect(getChecked()).toEqual(['Match system theme'])
    })

    it('follows the system while on Match system', async () => {
        const { isLight } = await openSite()

        setSystemTheme('dark')
        expect(getShownTheme()).toBe('dark')
        expect(isLight.value).toBe(false)

        setSystemTheme('light')
        expect(getShownTheme()).toBe('light')
        expect(isLight.value).toBe(true)
        expect(stored.size).toBe(0)
    })

    it('ignores the system on Dark', async () => {
        system.matches = true
        const { dark, isLight } = await openSite()
        await dark.trigger('click')

        setSystemTheme('light')
        expect(getShownTheme()).toBe('dark')
        expect(isLight.value).toBe(false)
    })

    it('works when storage is blocked', async () => {
        vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked, removeItem: blocked })
        const { dark, system: matchSystem, getChecked } = await openSite()
        const { useTheme } = await import('@/composables/useTheme')
        expect(getChecked()).toEqual(['Match system theme'])

        await dark.trigger('click')
        expect(getShownTheme()).toBe('dark')
        // What the navbar of the next page applies
        expect(useTheme().getTheme()).toBe('dark')

        await matchSystem.trigger('click')
        expect(getShownTheme()).toBe('light')
        expect(getChecked()).toEqual(['Match system theme'])
    })

    it('moves, selects and wraps around with the arrow keys', async () => {
        const { wrapper, light, dark, system: matchSystem, getChecked } = await openSite()
        const tabStops = () =>
            wrapper.findAll('[tabindex="0"]').map((button) => button.attributes('title'))
        matchSystem.element.focus()

        for (const [key, from, to] of [
            ['ArrowRight', matchSystem, light],
            ['ArrowDown', light, dark],
            ['ArrowUp', dark, light],
            ['ArrowLeft', light, matchSystem],
        ] as const) {
            await from.trigger('keydown', { key })
            expect(document.activeElement).toBe(to.element)
            expect(getChecked()).toEqual([to.attributes('title')])
            expect(tabStops()).toEqual([to.attributes('title')])
        }
        expect(stored.size).toBe(0)
    })

    it('leaves other keys and browser shortcuts alone', async () => {
        const { system: matchSystem, getChecked } = await openSite()

        await matchSystem.trigger('keydown', { key: 'ArrowLeft', altKey: true })
        await matchSystem.trigger('keydown', { key: 'Tab' })
        expect(getChecked()).toEqual(['Match system theme'])
    })
})
