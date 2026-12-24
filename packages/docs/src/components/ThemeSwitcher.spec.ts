import fs from 'node:fs'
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

const themeInit = fs.readFileSync('public/js/theme-init.js', 'utf8')
const getShownTheme = () => document.documentElement.getAttribute('data-theme')

/** Loads the site afresh, like opening a page: only what is stored carries over. */
async function openSite() {
    vi.resetModules()
    document.documentElement.removeAttribute('data-theme')
    new Function(themeInit)()
    const themeBeforeVue = getShownTheme()
    const { default: ThemeSwitcher } = await import('./ThemeSwitcher.vue')
    const { siteThemes, useTheme } = await import('@/composables/useTheme')
    const wrapper = mount(ThemeSwitcher, { attachTo: document.body })
    await wrapper.vm.$nextTick()
    return {
        wrapper,
        themeBeforeVue,
        names: siteThemes.map((theme) => (typeof theme === 'string' ? theme : theme.value)),
        isLight: useTheme().isLight,
        choose: (theme: string) => wrapper.get(`[value="${theme}"]`).setValue(),
    }
}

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
    vi.stubGlobal('matchMedia', () => system)
    vi.stubGlobal('localStorage', storage)
})

afterEach(() => {
    vi.unstubAllGlobals()
    document.documentElement.removeAttribute('data-theme')
})

describe('ThemeSwitcher', () => {
    it.each([
        ['light', true],
        ['dark', false],
        ['ocean', true],
        ['night', false],
    ])('applies and remembers %s, also before Vue loads', async (theme, expected) => {
        const { choose, isLight } = await openSite()
        await choose(theme)
        expect(getShownTheme()).toBe(theme)
        expect(isLight.value).toBe(expected)

        const next = await openSite()
        expect(next.themeBeforeVue).toBe(theme)
        expect(getShownTheme()).toBe(theme)
        expect(next.isLight.value).toBe(expected)
    })

    it('offers no theme that theme-init.js does not know', async () => {
        const { names } = await openSite()
        for (const name of names.filter((name) => name !== 'system')) {
            stored.set('theme', name)
            expect((await openSite()).themeBeforeVue).toBe(name)
        }
    })

    it('follows the system by default, and again after Match system', async () => {
        system.matches = true
        const { choose, isLight } = await openSite()
        expect(getShownTheme()).toBeNull()
        expect(isLight.value).toBe(false)

        await choose('ocean')
        expect(isLight.value).toBe(true)
        await choose('system')
        expect(getShownTheme()).toBeNull()
        expect(stored.size).toBe(0)
        expect(isLight.value).toBe(false)

        system.matches = false
        system.dispatchEvent(new Event('change'))
        expect(isLight.value).toBe(true)
    })

    it('ignores an unknown stored value', async () => {
        stored.set('theme', 'purple')
        const { themeBeforeVue, isLight } = await openSite()
        expect(themeBeforeVue).toBeNull()
        expect(getShownTheme()).toBeNull()
        expect(isLight.value).toBe(true)
    })

    it('works when storage is blocked', async () => {
        vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked, removeItem: blocked })
        const { choose, isLight } = await openSite()
        await choose('night')
        expect(getShownTheme()).toBe('night')
        expect(isLight.value).toBe(false)
    })
})
