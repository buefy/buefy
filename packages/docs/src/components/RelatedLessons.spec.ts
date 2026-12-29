import { mount, RouterLinkStub } from '@vue/test-utils'
import { expect, it } from 'vitest'

import learn from '@/data/learn.json'
import routes, { isComponentPage } from '@/data/routes'
import RelatedLessons from './RelatedLessons.vue'

const show = (page: string) =>
    mount(RelatedLessons, { props: { page }, global: { stubs: { RouterLink: RouterLinkStub } } })
const lessonsOn = (page: string) =>
    show(page)
        .findAllComponents(RouterLinkStub)
        .map((link) => (link.props('to') as { name?: string }).name)
        .filter((name) => name !== undefined)

const uses = learn.tracks.flatMap(({ id: track, lessons }) =>
    lessons.map(({ id, components }) => ({ name: `learn/${track}/${id}`, components })),
)
const components = [...new Set(uses.flatMap((lesson) => lesson.components))]

it('links up to three lessons on the page of every component that a lesson uses', () => {
    expect(components.length).toBeGreaterThan(25)
    for (const component of components) {
        const all = uses.filter((lesson) => lesson.components.includes(component))
        const shown = lessonsOn(`documentation/${component}`)
        expect(shown).toHaveLength(Math.min(all.length, 3))
        expect(all.map((lesson) => lesson.name)).toEqual(expect.arrayContaining(shown))
    }
})

it('starts with the lessons that are most about the component', () => {
    expect(lessonsOn('documentation/tag')[0]).toBe('learn/search-and-filter/chosen-filters')
    expect(show('documentation/tag').get('h2').text()).toContain('Lessons that use Tag')
})

it('shows nothing for a component without lessons', () => {
    const others = Object.keys(routes).filter(
        (page) => isComponentPage(routes[page]) && !components.includes(page.split('/')[1]),
    )
    expect(others.length).toBeGreaterThan(5)
    expect(others.filter((page) => show(page).find('section').exists())).toEqual([])
})
