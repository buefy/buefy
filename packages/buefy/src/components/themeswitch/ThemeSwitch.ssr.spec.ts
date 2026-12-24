// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { createSSRApp } from 'vue'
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
})
