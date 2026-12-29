import { enableAutoUnmount, mount } from '@vue/test-utils'
import Buefy from 'buefy'
import { afterEach, describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import type { RouteMeta } from 'vue-router'

import index from '@/search/buildIndex'
import routes, { isComponentPage } from '@/data/routes'
import { API_KINDS, apiRowId, isApiRow } from '@/utils/apiRows'
import type { ApiKind } from '@/utils/apiRows'
import ApiView from './ApiView.vue'
import type { ComponentInfo } from './ApiView.vue'

enableAutoUnmount(afterEach)

const files = import.meta.glob<ComponentInfo[]>('../pages/{components/*,installation}/api/*.ts', {
    eager: true,
    import: 'default',
})
const tables = Object.entries(files).map(
    ([path, data]) => [path.split('/').pop()!.slice(0, -3), data] as const,
)

async function open(page: string, data: ComponentInfo[], hash = '') {
    const router = createRouter({
        history: createMemoryHistory(),
        routes: [
            {
                path: `/documentation/${page}`,
                meta: routes[`documentation/${page}`] as RouteMeta,
                component: { template: '<i />' },
            },
        ],
    })
    await router.push(`/documentation/${page}${hash}`)
    const wrapper = mount(ApiView, {
        props: { data },
        global: { plugins: [router, Buefy] },
        attachTo: document.body,
    })
    return { router, wrapper }
}

it('covers the pages of all components', () => {
    const pages = Object.values(routes).filter(isComponentPage)
    expect(tables).toHaveLength(pages.length + 2) // and the options and icon sources
})

describe.each(tables)('the rows of %s', (page, data) => {
    it('have an address each, which the search knows', async () => {
        const { wrapper } = await open(page, data)
        const rows = wrapper.findAll('tbody tr:not(.is-empty)')
        const ids = rows.map((row) => row.get('td').attributes('id')!)
        const count = data
            .flatMap((section) =>
                (Object.keys(API_KINDS) as ApiKind[]).map((kind) => section[kind]),
            )
            .reduce((sum, list) => sum + (list?.length ?? 0), 0)
        expect(ids).toHaveLength(count)
        expect(new Set(ids).size).toBe(count)
        for (const id of ids) {
            expect(id).toMatch(/^api-[\w-]+$/)
            expect(isApiRow(`#${id}`)).toBe(true)
        }
        expect(rows.map((row) => row.get('.api-row-link').attributes('href'))).toEqual(
            ids.map((id) => `#${id}`),
        )

        const known = index[`documentation/${page}`].api!.flatMap(([part, ...lists]) =>
            (Object.keys(API_KINDS) as ApiKind[]).flatMap((kind, position) =>
                lists[position]
                    .split(' ')
                    .filter(Boolean)
                    .map((name) => apiRowId(page, part, kind, name)),
            ),
        )
        expect(known.length).toBeGreaterThan(0)
        expect(known.filter((id) => !ids.includes(id))).toEqual([])
    })
})

const table = tables.find(([page]) => page === 'table')![1]

it('names the link and marks the row that it leads to', async () => {
    const { router, wrapper } = await open('table', table)
    const cell = wrapper.get('#api-table-prop-sticky-header')
    const link = cell.get('a')
    expect(link.attributes('aria-label')).toBe('Link to prop sticky-header')
    expect(wrapper.find('.is-linked').exists()).toBe(false)

    await link.trigger('click', { ctrlKey: true })
    expect(router.currentRoute.value.hash).toBe('')
    await link.trigger('click')
    await router.isReady()
    await new Promise((resolve) => setTimeout(resolve))
    expect(router.currentRoute.value.hash).toBe('#api-table-prop-sticky-header')
    expect(wrapper.findAll('.is-linked')).toHaveLength(1)
    expect(wrapper.get('.is-linked').text()).toContain('sticky-header')
})

it('shows types with angle brackets', async () => {
    const { wrapper } = await open('table', table)
    expect(wrapper.get('#api-table-prop-data').element.parentElement!.textContent).toContain(
        'Array<Object>',
    )
})

it('keeps the addresses that people have', () => {
    expect(apiRowId('table', 'Table', 'props', 'sticky-header')).toBe(
        'api-table-prop-sticky-header',
    )
    expect(apiRowId('table', 'Column', 'slots', 'header')).toBe('api-table-column-slot-header')
    expect(apiRowId('breadcrumb', 'Breadcrumb Item', 'props', 'tag')).toBe(
        'api-breadcrumb-item-prop-tag',
    )
    expect(apiRowId('themeswitcher', 'Theme Switcher', 'events', 'change')).toBe(
        'api-themeswitcher-event-change',
    )
    expect(apiRowId('datepicker', undefined, 'events', 'update:modelValue')).toBe(
        'api-datepicker-event-update-modelValue',
    )
    expect(isApiRow('#api-view')).toBe(false)
})
