import { expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'

import ImproveThis from './ImproveThis.vue'

vi.mock('vue-router', () => ({ useRoute: () => ({ path: '/documentation/table' }) }))

it('reports a problem with the address of the page', () => {
    const links = mount(ImproveThis, { props: { githubPath: 'a.vue' } }).findAll('a')
    const url = new URL(links[1].attributes('href')!)
    expect(url.origin + url.pathname).toBe('https://github.com/buefy/buefy/issues/new')
    expect(url.searchParams.get('title')).toBe('Docs: /documentation/table')
    expect(url.searchParams.get('body')).toContain('Page: https://buefy.org/documentation/table\n')
})
