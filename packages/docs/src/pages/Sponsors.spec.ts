import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount, RouterLinkStub } from '@vue/test-utils'

import type { Supporters } from '@/supporters/types'

const base: Supporters = {
    fetchedAt: '2026-12-24T12:00:00.000Z',
    minimums: { backer: 5, sponsor: 100 },
    sponsors: [],
    backers: [],
    oneTime: [],
}
const person = (name: string, image: string | null = null) => ({
    name,
    url: `https://opencollective.com/${name.toLowerCase().replace(' ', '-')}`,
    image,
})

async function mountPage(supporters: Supporters | null) {
    vi.resetModules()
    vi.doMock('@/data/supporters', () => ({ default: supporters }))
    const { default: Sponsors } = await import('./Sponsors.vue')
    return mount(Sponsors, { global: { stubs: { RouterLink: RouterLinkStub } } })
}

afterEach(() => {
    vi.doUnmock('@/data/supporters')
})

describe('Sponsors page', () => {
    it('lists sponsors and keeps a smaller invitation', async () => {
        const page = await mountPage({ ...base, sponsors: [person('Acme', '/acme.png')] })
        const list = page.get('.supporter-list.is-sponsors')
        expect(list.get('a').attributes('href')).toBe('https://opencollective.com/acme')
        expect(list.get('img').attributes('src')).toBe('/acme.png')
        expect(page.find('.sponsor-invitation').exists()).toBe(false)
        expect(page.text()).toContain('Want to see your organization here?')
    })

    it('invites sponsors when there are none, without claiming to have had none', async () => {
        const page = await mountPage(base)
        expect(page.get('.sponsor-invitation a').text()).toBe('Become a sponsor')
        expect(page.text()).not.toMatch(/first sponsor/i)
    })

    it('says how often the list is updated, and when it last was', async () => {
        const note = (await mountPage(base)).get('.supporters-note').text()
        expect(note).toContain('updated about every two weeks')
        expect(note).toContain('Last updated on December 24, 2026')
    })

    it('handles no contributors at all', async () => {
        const page = await mountPage(base)
        expect(page.find('.supporter-list').exists()).toBe(false)
        expect(page.text()).toContain('no publicly listed recurring backers')
        expect(page.text()).not.toContain('One-time contributors')
    })

    it('keeps one-time contributors apart from backers', async () => {
        const page = await mountPage({ ...base, backers: [person('Ana')], oneTime: [person('Bo')] })
        expect(page.get('.is-backers').text()).toContain('Ana')
        expect(page.get('.is-backers').text()).not.toContain('Bo')
        expect(page.get('.is-names').text()).toContain('Bo')
    })

    it('shows initials without an image, and no link for guests', async () => {
        const guest = { name: 'Ana Maria Silva', url: null, image: null }
        const page = await mountPage({ ...base, oneTime: [guest] })
        expect(page.get('.is-names .supporter-image').text()).toBe('AS')
        expect(page.find('.is-names a').exists()).toBe(false)
    })

    it('never reports missing data as having no supporters', async () => {
        const page = await mountPage(null)
        expect(page.text()).toContain("couldn't load the list of supporters")
        expect(page.find('.sponsor-invitation').exists()).toBe(false)
        expect(page.text()).not.toContain('no publicly listed')
        expect(page.findAll('.support-options li')).toHaveLength(3)
    })

    it('shows the amounts from Open Collective', async () => {
        const page = await mountPage({ ...base, minimums: { backer: 7, sponsor: 1500 } })
        const amounts = page.findAll('.support-amount').map((amount) => amount.text())
        expect(amounts).toEqual(['From $7 a month', 'From $1,500 a month', 'Any amount'])
    })
})
