// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'

import Buefy, { defineCssAdapter } from '../index'
import type { CssAdapterFunction } from '../index'

const render = (template: string, ...adapters: CssAdapterFunction[]) =>
    renderToString(
        createSSRApp({ template }).use(Buefy, { cssAdapter: adapters.map(defineCssAdapter) }),
    )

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

    it('asks a list in order, which each app has for itself', async () => {
        const icon: CssAdapterFunction = ({ name }) => (name === 'icon' ? 'own-icon' : undefined)
        const template = '<b-icon icon="home" /><b-button /><b-tag />'
        const html = await Promise.all([
            render(template, icon, () => 'one'),
            render(template, () => 'two', icon),
            render(template),
        ])
        const classesOf = (text: string) => [
            /<span class="(.*?)"/.exec(text)![1],
            /<button class="(.*?)"/.exec(text)![1],
        ]
        expect(html.map(classesOf)).toEqual([
            ['own-icon', 'one'],
            ['two', 'two'],
            ['icon', 'button'],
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
