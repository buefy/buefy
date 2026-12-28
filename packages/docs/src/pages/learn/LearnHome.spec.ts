import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { beforeAll, beforeEach, expect, it, vi } from 'vitest'

import type * as learnData from '@/data/learn'

const data = vi.hoisted(() => ({ tracks: [] as object[], lessons: [] as object[] }))
vi.mock('@/data/learn', () => ({
    get tracks() {
        return data.tracks
    },
    get lessons() {
        return data.lessons
    },
    lessonsOf: (track: object) =>
        data.lessons.filter((lesson) => (lesson as learnData.Lesson).track === track),
    get mainTracks() {
        return (data.tracks as learnData.LearnTrack[]).filter(({ ready, area }) => ready && area)
    },
    hasAllOfLearn: true,
}))
vi.mock('@/data/learn-cuts.json', () => ({ default: { 'first-steps': '<b>Result</b>' } }))

const stored = new Map<string, string>()
vi.stubGlobal('localStorage', {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => void stored.set(key, value),
    removeItem: (key: string) => void stored.delete(key),
})

/** Gives Learn these tracks, with two lessons each if they are ready. */
function fill(...list: [id: string, level: learnData.LearnLevel, ready?: boolean][]) {
    data.tracks = list.map(([id, level, ready = true]) => ({
        ...{ id, level, ready, title: `Track ${id}`, shows: `About ${id}.`, lessons: [] },
        area: level === 'side' ? undefined : 'forms',
    }))
    data.lessons = (data.tracks as learnData.LearnTrack[]).flatMap((track) =>
        (track.ready ? [1, 2] : []).map((number) => ({
            ...{ id: `${track.id}/${number}`, number, track, minutes: 4 + number, components: [] },
            ...{ title: `Lesson ${number}`, page: `learn/${track.id}/${number}` },
        })),
    )
}
/** Marks lessons as done, as the site has stored it before there was a chooser. */
const store = (at: Record<string, string>) =>
    stored.set('buefy-learn', JSON.stringify({ v: 1, done: Object.keys(at), at }))
const readStored = () => JSON.parse(stored.get('buefy-learn') ?? '{}')

async function open(address = '/learn') {
    const component = { template: '<div />' }
    const pages = (data.lessons as learnData.Lesson[]).map(({ page }) => page)
    const router = createRouter({
        history: createMemoryHistory(),
        routes: [
            'learn',
            'learn/certificate',
            'playground',
            'documentation/migration',
            ...pages,
        ].map((name) => ({
            name,
            path: `/${name}`,
            component,
        })),
    })
    await router.push(address)
    vi.resetModules()
    const { default: Buefy } = await import('buefy')
    const { default: LearnHome } = await import('./LearnHome.vue')
    const page = mount(LearnHome, { global: { plugins: [Buefy, router] } })
    const openTracks = () =>
        page
            .findAll('.learn-track button[aria-expanded="true"]')
            .map((button) => button.text().replace('Track ', ''))
    const start = page.get('.learn-hero .button')
    const lead = () => page.get('.learn-lead').text()
    const choose = (label: string) =>
        page
            .findAll('.learn-who label')
            .find((option) => option.text() === label)!
            .get('input')
            .setValue()
    /** What the list says next to the tracks, by their ids. */
    const marks = () =>
        Object.fromEntries(
            page
                .findAll('.learn-track:has(.learn-mark)')
                .map((track) => [track.attributes('id'), track.get('.learn-mark').text()]),
        )
    return { page, router, openTracks, start, lead, choose, marks }
}

// All of Buefy, which takes longer the first time than a test may
beforeAll(() => import('./LearnHome.vue'), 60_000)

beforeEach(() => {
    stored.clear()
    document.body.replaceChildren()
    fill(
        ['first-steps', 1],
        ['build-a-form', 2],
        ['table', 2],
        ['own', 3, false],
        ['from-vue-2', 'side'],
    )
})

it('groups the tracks by level, and marks those that are not written', async () => {
    const { page } = await open()
    const levels = page.findAll('.learn-level')
    expect(levels.map((level) => level.get('h3').text())).toEqual([
        'Start here',
        'Build thingsin any order',
        'Make it yours',
        'Coming from Vue 2only if you have an old app',
    ])
    expect(levels[1].findAll('h4').map((title) => title.text())).toEqual([
        'Track build-a-form',
        'Track table',
    ])
    expect(levels[2].text()).toContain('Not written yet')
    expect(levels[2].find('button, a').exists()).toBe(false)
})

it('shows results as pictures, which are out of reach', async () => {
    const { page } = await open()
    const cut = page.get('#first-steps .learn-cut')
    expect(cut.element.innerHTML).toBe('<b>Result</b>')
    expect(cut.attributes()).toMatchObject({ inert: '', 'aria-hidden': 'true' })
})

it('starts with all tracks closed, and opens one at a time', async () => {
    const { page, openTracks, start, lead } = await open()
    expect(openTracks()).toEqual([])
    expect(start.text()).toBe('Start the first lesson')
    expect(lead()).toContain('Short lessons with a live editor')
    const button = page.get('#table h4 button')
    expect(page.find(`[id="${button.attributes('aria-controls')}"]`).exists()).toBe(true)
    await button.trigger('click')
    expect(openTracks()).toEqual(['table'])
    // Anywhere in the row
    await page.get('#build-a-form .learn-cut').trigger('click')
    expect(openTracks()).toEqual(['build-a-form'])
    await page.get('#build-a-form h4 button').trigger('click')
    expect(openTracks()).toEqual([])
})

it('counts the minutes that are left', async () => {
    store({ 'table/1': '2026-12-05' })
    const { page } = await open()
    expect(page.get('#first-steps .learn-numbers').text()).toMatch(/^2 lessons\s*11 min$/)
    expect(page.get('#table .learn-numbers').text()).toMatch(/^1 of 2 done\s*6 min left$/)
})

it('goes on with the track of the last day', async () => {
    store({
        'first-steps/1': '2026-12-01',
        'table/1': '2026-12-05',
        'build-a-form/1': '2026-12-03',
    })
    const { openTracks, start, lead } = await open()
    expect(openTracks()).toEqual(['table'])
    expect(start.text()).toBe('Continue with lesson 2: Lesson 2')
    expect(start.attributes('href')).toBe('/learn/table/2')
    expect(lead()).toBe(
        'In Track table you’ve done 1 of 2 lessons. The rest takes about 6 minutes.',
    )
})

it('goes on with the next track, and not with one that was left out before', async () => {
    store({ 'build-a-form/1': '2026-12-01', 'build-a-form/2': '2026-12-01' })
    const { page, openTracks, start, lead } = await open()
    expect(openTracks()).toEqual(['table'])
    expect(start.text()).toBe('Next track: Track table')
    expect(lead()).toBe('You’ve finished Track build-a-form.')
    expect(page.get('#build-a-form .learn-numbers').text()).toContain('All 2 done')
})

it('sends nobody to the side path', async () => {
    const all = ['first-steps', 'build-a-form', 'table'].flatMap((id) => [`${id}/1`, `${id}/2`])
    store(Object.fromEntries(all.map((id) => [id, '2026-12-01'])))
    const { page, openTracks, start, lead } = await open()
    expect(openTracks()).toEqual([])
    expect(start.attributes('href')).toBe('/playground')
    expect(page.findAll('.learn-hero a').map((link) => link.attributes('href'))).toEqual([
        '/learn/certificate?track=all',
        '/playground',
    ])
    expect(lead()).toBe('You’ve finished all of Learn: 3 tracks.')
})

it('links a finished track to its certificate', async () => {
    store({
        'build-a-form/1': '2026-12-01',
        'build-a-form/2': '2026-12-01',
        'table/1': '2026-12-02',
    })
    const { page, openTracks } = await open()
    const links = page.findAll('.learn-numbers a')
    expect(links.map((link) => link.attributes('href'))).toEqual([
        '/learn/certificate?track=build-a-form',
    ])
    expect(links[0].attributes('aria-label')).toBe('Your certificate for Track build-a-form')
    expect(page.find('.learn-hero a[href*="certificate"]').exists()).toBe(false)
    // The rest of the row opens the track
    await links[0].trigger('click')
    expect(openTracks()).toEqual(['table'])
})

it('opens the track of the address', async () => {
    const { router, openTracks } = await open('/learn#table')
    expect(openTracks()).toEqual(['table'])
    await router.push('/learn#from-vue-2')
    await flushPromises()
    expect(openTracks()).toEqual(['from-vue-2'])
})

it('says where to start, and remembers the answer', async () => {
    const { page, choose, start, marks } = await open()
    await choose('I know Vue but not Buefy')
    expect(start.text()).toBe('Start with Track build-a-form')
    expect(marks()).toEqual({ 'first-steps': 'Only lesson 2', 'build-a-form': 'Start here' })
    expect(page.get('.learn-advice').text()).toContain('You can skip First steps')
    expect(readStored()).toMatchObject({ v: 1, done: [], who: 'vue' })

    await choose('I have an app on Buefy for Vue 2')
    expect(start.attributes('href')).toBe('/learn/from-vue-2/1')
    expect(page.get('.learn-advice').text()).toContain('Do the 2 Vue 2 lessons')
    const again = await open()
    expect(again.page.get<HTMLInputElement>('[value="vue2"]').element.checked).toBe(true)
    expect(again.marks()).toMatchObject({ 'from-vue-2': 'Start here' })
})

it('names only tracks that are written', async () => {
    fill(['build-a-form', 2], ['table', 2])
    const { page, choose, start, marks } = await open()
    const texts = []
    for (const option of page.findAll('.learn-who label')) {
        await choose(option.text())
        texts.push(page.get('.learn-advice').text(), start.text())
    }
    expect(texts.join(' ')).not.toMatch(/First steps|your own components|Vue 2 lesson/)
    expect(start.attributes('href')).toBe('/documentation/migration')
    expect(marks()).toEqual({})
})

it('drops the mark of a track that the reader has started', async () => {
    store({ 'build-a-form/1': '2026-12-01' })
    const { choose, marks, start } = await open()
    await choose('I know Vue but not Buefy')
    expect(marks()).toEqual({ 'first-steps': 'Only lesson 2' })
    expect(start.text()).toContain('Continue with lesson 2')
    expect(readStored().done).toEqual(['build-a-form/1'])
})

it('ignores an answer that it does not know', async () => {
    stored.set('buefy-learn', JSON.stringify({ v: 1, done: [], at: {}, who: '__proto__' }))
    const { page, start } = await open()
    expect(start.text()).toBe('Start the first lesson')
    expect(page.get('.learn-advice').text()).toContain('Your answer marks where to start')
})

it('forgets the answer with the progress, and brings both back', async () => {
    store({ 'table/1': '2026-12-05' })
    const { page, choose, start } = await open()
    await choose('I’m new to Vue components')
    await page.get('.learn-foot button').trigger('click')
    expect(stored.has('buefy-learn')).toBe(false)
    expect(start.text()).toBe('Start the first lesson')
    expect(page.find('.learn-foot button').exists()).toBe(false)
    expect(page.findAll<HTMLInputElement>('.learn-who input:checked')).toHaveLength(0)

    document.querySelector<HTMLElement>('.snackbar .button')!.click()
    await flushPromises()
    expect(readStored()).toMatchObject({ done: ['table/1'], who: 'new' })
    expect(start.text()).toContain('Continue with lesson 2')
})

it('changes the button of the code line, with the text as text', async () => {
    const { page } = await open()
    const button = page.get('.try-result .button')
    expect(button.classes()).toEqual(expect.arrayContaining(['is-primary', 'is-rounded']))
    await page.get('[aria-label="type"]').setValue('is-danger')
    await page.get('[aria-label="rounded"]').setValue('false')
    await page.get('[aria-label="Text of the button"]').setValue('<img src=x>')
    expect(button.classes()).toContain('is-danger')
    expect(button.classes()).not.toContain('is-rounded')
    expect(button.text()).toBe('<img src=x>')
    expect(button.find('img').exists()).toBe(false)
    expect(page.get('output').text().replace(/\s+/g, ' ')).toBe(
        'The result is a button of type is-danger with the icon send and the text <img src=x>.',
    )
})
