import { afterEach, expect, it } from 'vitest'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { BDropdown, BDropdownItem } from 'buefy'

enableAutoUnmount(afterEach)

it.each([
    [true, '/'],
    [false, '/next'],
])('a router-link in an item with disabled=%s goes to %s', async (disabled, path) => {
    const page = { template: '<p />' }
    const router = createRouter({
        history: createMemoryHistory(),
        routes: ['/', '/next'].map((path) => ({ path, component: page })),
    })
    await router.push('/')
    const wrapper = mount(
        {
            components: { BDropdown, BDropdownItem },
            data: () => ({ disabled }),
            template: `<b-dropdown inline><b-dropdown-item has-link :disabled="disabled">
                <router-link to="/next">Next</router-link></b-dropdown-item></b-dropdown>`,
        },
        { global: { plugins: [router] }, attachTo: document.body },
    )
    // a click of the mouse, or of the browser for Enter
    await wrapper.find('a').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe(path)
})
