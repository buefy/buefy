// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'

import ThemeSwitch from './ThemeSwitch.vue'

describe('BThemeSwitch on a server', () => {
    it('renders without `window`, `document` or `localStorage`', async () => {
        expect(typeof window).toBe('undefined')
        const checkedIn = async (props: Record<string, unknown>) => {
            const html = await renderToString(createSSRApp(ThemeSwitch, props))
            const input = html.match(/<input[^>]*>/g)!.filter((tag) => / checked/.test(tag))
            return input.map((tag) => /value="(\w+)"/.exec(tag)![1])
        }
        expect(await checkedIn({})).toEqual(['system'])
        expect(await checkedIn({ modelValue: 'dark' })).toEqual(['dark'])
        // Nothing is kept for the next request
        expect(await checkedIn({})).toEqual(['system'])
    })

    const themes = ['light', 'dark', { value: 'ocean', label: 'Ocean', icon: 'waves' }, 'system']
    const variants = ['icons', 'toggle', 'swap', 'buttons', 'radio', 'dropdown'] as const

    it.each(variants)('renders the %s variant with its icons', async (variant) => {
        const html = await renderToString(createSSRApp(ThemeSwitch, { variant, themes }))
        expect(html).toContain(`b-theme-switch is-${variant}`)
        // The pair of `toggle` and `swap` is light and dark
        const hasAll = variant !== 'toggle' && variant !== 'swap'
        expect(html.includes('mdi-waves')).toBe(hasAll)
        expect(html.includes('Ocean')).toBe(hasAll)
        expect(html).toContain('<svg')
    })

    it.each(variants)('renders the icon slot in the %s variant', async (variant) => {
        const app = createSSRApp(() =>
            h(
                ThemeSwitch,
                { variant, themes },
                { icon: ({ value }: { value: string }) => h('b', `${value}!`) },
            ),
        )
        const html = await renderToString(app)
        expect(html).toContain('<b>light!</b>')
        expect(html).not.toContain('mdi-waves')
    })

    it.each(['toggle', 'swap'] as const)(
        'renders nothing for %s with one theme',
        async (variant) => {
            const app = createSSRApp(ThemeSwitch, { variant, themes: ['light'] })
            app.config.warnHandler = () => {}
            expect(await renderToString(app)).not.toMatch(/<(input|button)/)
        },
    )

    it('renders the default slot', async () => {
        const app = createSSRApp(() =>
            h(ThemeSwitch, null, {
                default: ({ theme }: { theme: string }) => h('output', theme),
            }),
        )
        expect(await renderToString(app)).toContain('<output>system</output>')
    })
})
