import fs from 'node:fs'
import { flushPromises, mount } from '@vue/test-utils'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import type { VueWrapper } from '@vue/test-utils'
import Buefy from 'buefy'

import Start from './Start.vue'

vi.mock('vue-router', () => ({ useRoute: () => ({ path: '/documentation/start', hash: '' }) }))

describe('the tutorials', () => {
    let page: VueWrapper
    beforeAll(async () => {
        vi.stubGlobal('fetch', async () => new Response('', { status: 404 }))
        page = mount(Start, {
            global: {
                plugins: [Buefy],
                directives: { highlight: {} },
                stubs: { RouterLink: { template: '<a><slot /></a>' } },
            },
        })
        await flushPromises()
        vi.unstubAllGlobals()
    })

    /** The heading and the code of each step. */
    const stepsOf = (tab: string) => {
        const button = page.findAll('[role="tab"]').find((item) => item.text() === tab)!
        const steps = page
            .get(`[id="${button.attributes('aria-controls')}"]`)
            .findAll('.media.mb-5')
        return steps.map((step) => [step.get('h3').text(), step.get('pre code').text()])
    }

    it.each([
        ['Vite + Vue 3', 'src/App.vue'],
        ['Nuxt', 'app/app.vue'],
    ])('of %s ends with a Buefy component on the screen', (tab, file) => {
        const [component, start] = stepsOf(tab).slice(-2)
        expect(component[0]).toContain(file)
        expect(component[1]).toContain('<b-button')
        expect(start[1]).toBe('npm run dev')
    })

    it('puts the plugin where Nuxt 4 looks for it', () => {
        const plugin = stepsOf('Nuxt').find(([, code]) => code.includes('defineNuxtPlugin'))!
        expect(plugin[0]).toContain('app/plugins/buefy.ts')
    })
})

it('gives the page one element with the id of the app', () => {
    const [host] = /id="[^"]*"/.exec(fs.readFileSync('index.html', 'utf8').split('<body>')[1])!
    expect(fs.readFileSync('src/App.vue', 'utf8')).not.toContain(host)
    expect(fs.readFileSync('src/main.ts', 'utf8')).toContain(`mount('#${host.slice(4, -1)}')`)
})
