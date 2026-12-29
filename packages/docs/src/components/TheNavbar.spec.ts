import { mount } from '@vue/test-utils'
import { createApp } from 'vue'
import { expect, it, vi } from 'vitest'

import { createDocsRouter } from '@/router'
import TheNavbar from './TheNavbar.vue'

it.each([
    ['documentation', 'Documentation'],
    ['documentation/button', 'Documentation'],
    ['learn', 'Learn'],
    ['learn/show-a-table/columns', 'Learn'],
    ['playground', 'Playground'],
    ['extensions/sortablejs', 'Extensions'],
    ['expo', 'Expo'],
])('marks the section of %s', (name, section) => {
    const router = createDocsRouter(createApp({}))
    const wrapper = mount(TheNavbar, {
        global: {
            mocks: { $route: { name, path: `/${name}` }, $eventHub: { on: vi.fn(), off: vi.fn() } },
            stubs: {
                RouterLink: { props: ['to'], template: '<a><slot /></a>' },
                VersionMenu: true,
            },
        },
    })
    expect(router.hasRoute(name)).toBe(true)
    const active = wrapper.findAll('.navbar-end a.is-active').map((link) => link.text())
    expect(active).toEqual([section])
})
