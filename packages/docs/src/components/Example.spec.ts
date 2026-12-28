import { flushPromises, mount } from '@vue/test-utils'
import { expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'

import { takeOver } from '@/learn/handOver'
import Example from './Example.vue'

async function show(props: object) {
    const page = { template: '<i />' }
    const router = createRouter({
        history: createMemoryHistory(),
        routes: [
            { path: '/button', component: page, meta: { title: 'Button' } as never },
            { path: '/playground', name: 'playground', component: page },
        ],
    })
    await router.push('/button')
    const code = '<template>one</template>'
    const wrapper = mount(Example, {
        props: { code, title: 'Sizes', ...props },
        global: { plugins: [router], directives: { highlight: {} } },
    })
    return { wrapper, router, code }
}
const BUTTON = '[aria-label="Open “Sizes” in the Playground"]'

it('opens its code in the Playground', async () => {
    const component = { template: '<p />', runsInPlayground: true }
    const { wrapper, router, code } = await show({ component })
    await wrapper.get(BUTTON).trigger('click')
    await flushPromises()
    await expect.poll(() => router.currentRoute.value.name).toBe('playground')
    expect(takeOver()).toEqual({
        files: { 'App.vue': code },
        open: 'App.vue',
        from: 'the example “Sizes” from the page “Button”',
    })
})

it('has no button when the Playground cannot run it', async () => {
    const { wrapper } = await show({ component: { template: '<p />' } })
    expect(wrapper.find(BUTTON).exists()).toBe(false)
    expect(wrapper.text()).toContain('StackBlitz')
})
