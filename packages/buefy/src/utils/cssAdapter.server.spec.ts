// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'

import Buefy from '../index'
import type { CssAdapter } from '../index'

const render = (template: string, cssAdapter?: CssAdapter) =>
    renderToString(createSSRApp({ template }).use(Buefy, { cssAdapter }))

describe('the cssAdapter option on a server', () => {
    it('gives the classes, next to those of the app', async () => {
        expect(typeof window).toBe('undefined')
        const html = await render(
            `<b-button class="own" /><b-radio size="is-small">A</b-radio>`,
            ({ name }) => `x-${name}`,
        )
        expect(html.match(/class="[^"]*"/g)).toEqual([
            'class="x-button own"',
            'class="b-radio x-radio"',
            'class="x-radio.input"',
            'class="x-radio.check"',
            'class="x-radio.label"',
        ])
    })

    it('does not reach another request', async () => {
        const template = '<b-button />'
        const html = await Promise.all([
            render(template, () => 'one'),
            render(template),
            render(template, () => 'two'),
        ])
        expect(html.map((text) => /class="(.*?)"/.exec(text)![1])).toEqual(['one', 'button', 'two'])
    })
})
