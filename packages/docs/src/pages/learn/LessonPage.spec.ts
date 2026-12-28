import { enableAutoUnmount, flushPromises, mount, RouterLinkStub } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { lessons, lessonsOf, tracks } from '@/data/learn'
import type { Lesson } from '@/data/learn'
import { DocsPager } from '@/learn/docs'
import { focusTitle } from '@/router/guards'
import LessonPage from './LessonPage.vue'

// The editor and the result have tests of their own
vi.mock('@/learn/LearnWorkbench.vue', () => ({
    default: defineComponent({
        setup(_, { slots, expose }) {
            expose({ getFiles: () => ({}) })
            return () => h('div', slots.text?.())
        },
    }),
}))
enableAutoUnmount(afterEach)
// The first lesson compiles the whole library, which can take long on a busy machine
vi.setConfig({ testTimeout: 60_000 })

const stored = new Map<string, string>()
vi.stubGlobal('localStorage', {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => void stored.set(key, value),
    removeItem: (key: string) => void stored.delete(key),
})
beforeEach(() => stored.clear())

const items = lessonsOf(tracks[0])
const last = items.length - 1

async function openLesson({ page }: Lesson, done: Lesson[]) {
    stored.set('buefy-learn', JSON.stringify({ v: 1, done: done.map(({ id }) => id) }))
    const router = createRouter({
        history: createMemoryHistory(),
        routes: [{ name: page, path: '/', component: {} }],
    })
    await router.push('/')
    const wrapper = mount(LessonPage, {
        global: {
            plugins: [router],
            stubs: {
                RouterLink: RouterLinkStub,
                LessonBar: true,
                DocsPager: true,
                ImproveThis: true,
            },
        },
    })
    await vi.waitFor(() => wrapper.get('.learn-checks input'), 50_000)
    return wrapper
}

/** Does the lesson, and returns what the page says then. */
async function doLesson(lesson: Lesson, done: Lesson[]) {
    const wrapper = await openLesson(lesson, done)
    for (const input of wrapper.findAll('.learn-checks input')) await input.setValue(true)
    await flushPromises()
    return wrapper.get('.learn-done').text()
}

it('goes on to the next lesson', async () => {
    expect(await doLesson(items[0], [])).toContain(`Next: ${items[1].title}`)
})

it('goes back from the last lesson to one that was left out', async () => {
    const text = await doLesson(items[last], items.slice(2, last))
    expect(text).toContain(`Next: ${items[0].title}`)
    expect(text).not.toContain('Track done.')
    expect(await doLesson(items[last], [items[0], ...items.slice(2, last)])).toContain(
        `Next: ${items[1].title}`,
    )
})

it('ends the track with whichever lesson is the last open one', async () => {
    expect(await doLesson(items[last], items.slice(0, last))).toContain('Track done.')
    expect(await doLesson(items[1], [items[0], ...items.slice(2)])).toContain('Track done.')
})

it('goes on when somebody does a finished track again, up to its end', async () => {
    const text = await doLesson(items[0], items)
    expect(text).toContain(`Next: ${items[1].title}`)
    expect(text).not.toContain('Track done.')
    expect(await doLesson(items[last], items)).toContain('Track done.')
})

const side = lessons.filter(({ track }) => track.level === 'side')
const main = lessons.filter((lesson) => !side.includes(lesson))

it.each([
    ['all of Learn', main],
    ['the side path', side],
])('ends %s with the certificates, and not with other lessons', async (_name, way) => {
    const end = way.at(-1)!
    const own = lessonsOf(end.track)
    const wrapper = await openLesson(end, [])
    const [{ pages }] = wrapper.getComponent(DocsPager).props('menu')
    expect(pages).toEqual(way.map(({ page }) => page))
    expect(wrapper.get('.lesson-end').text()).toContain(`when all ${own.length} lessons`)
    wrapper.unmount()

    const links = async (done: Lesson[]) => {
        const page = await openLesson(end, done)
        const ends = page
            .findAllComponents(RouterLinkStub)
            .filter(({ element }) => element.closest('.lesson-end'))
        const names = ends.map((link) => link.props('to').query.track)
        page.unmount()
        return names
    }
    expect(await links(own)).toEqual([end.track.id])
    expect(await links(lessons)).toEqual([end.track.id, 'all'])
})

it('offers the certificate for all of Learn with the last lesson of it', async () => {
    const end = main.at(-1)!
    expect(await doLesson(end, main.slice(0, -1))).toContain('Certificate for all of Learn')
    expect(await doLesson(end, lessonsOf(end.track))).not.toContain('all of Learn')
})

it.each([
    ['a link', 'puts the focus on its title', true],
    ['the address', 'leaves the focus alone', false],
])('opened by %s, it %s once it has loaded', async (_name, _text, isLink) => {
    const [lesson] = items
    const router = createRouter({
        history: createMemoryHistory(),
        routes: [
            { path: '/', component: {} },
            { name: lesson.page, path: '/lesson', component: {} },
        ],
    })
    router.afterEach(focusTitle)
    if (isLink) await router.push('/')
    await router.push('/lesson')
    const wrapper = mount(LessonPage, {
        attachTo: document.body,
        global: { plugins: [router], stubs: { LessonBar: true, DocsPager: true } },
    })
    await vi.waitFor(() => wrapper.get('.learn-checks input'), 50_000)
    await flushPromises()
    const title = isLink ? wrapper.get('h1').element : document.body
    expect(document.activeElement).toBe(title)
})
