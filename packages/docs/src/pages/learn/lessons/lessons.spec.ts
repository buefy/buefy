/** Keeps the lists of lessons in agreement, and the code readable in the editor. */
import { describe, expect, it } from 'vitest'

import { areas, tracks } from '@/data/learn'
import learn from '@/data/learn.json'
import menu from '@/data/menu'
import routes from '@/data/routes'

import { changesOf, lessons, solutionOf, startOf } from './testTrack'

interface Lesson {
    folder: string
    open?: string
    readonly?: string[]
}

const specs = import.meta.glob('./*/*.spec.ts')
/** The others are only planned, and have no lessons. */
const written = learn.tracks.filter(({ ready }) => ready)

describe('lessons', () => {
    it('are listed in learn.json, in the order of their folders', () => {
        const listed = learn.tracks.map((track) =>
            track.lessons.map(({ folder }) => `${track.id}/${folder}`),
        )
        expect(listed).toEqual(listed.map((track) => [...track].sort()))
        expect(listed.flat().sort()).toEqual(lessons)
    })

    it('are in the menu, in the same order', () => {
        const tracks = menu.learn.filter(({ category }) =>
            learn.tracks.some(({ title }) => title === category),
        )
        expect(tracks.map(({ category, pages }) => ({ category, pages }))).toEqual(
            written.map(({ id, title, lessons }) => ({
                category: title,
                pages: lessons.map((lesson) => `learn/${id}/${lesson.id}`),
            })),
        )
    })

    it('have a page, and name pages of components', () => {
        for (const track of learn.tracks) {
            for (const { id, folder, components } of track.lessons) {
                expect(folder).toMatch(new RegExp(`^\\d\\d-${id}$`))
                expect(routes[`learn/${track.id}/${id}`]).toMatchObject({
                    path: `/learn/${track.id}/${id}`,
                    githubPath: `pages/learn/lessons/${track.id}/${folder}/Text.vue`,
                    menu: 'learn',
                    hideSidebar: true,
                })
                for (const component of components) {
                    expect(routes).toHaveProperty([`documentation/${component}`])
                }
            }
        }
    })

    it('have a summary that fits on the certificate', () => {
        for (const { id, builds, covers, short, area } of tracks) {
            expect(builds, id).toMatch(/^[a-z].{0,71}(?<!\.)$/)
            expect(short, id).toMatch(/^[a-z].{0,23}(?<!\.)$/)
            expect([3, 4], id).toContain(covers.length)
            for (const item of covers) expect(item, id).toMatch(/^.{1,28}(?<!\.)$/)
            if (area) expect(areas).toHaveProperty(area)
        }
        // Also with the planned ones, so that nobody writes a track that has no place
        for (const area of Object.keys(areas)) {
            expect(tracks.filter((track) => track.area === area).length).toBeLessThan(4)
        }
        expect(Object.keys(areas)).toHaveLength(5)
    })

    it('are tested, by a spec file for each track', () => {
        const files = written.map(({ id }) => `./${id}/${id}.spec.ts`)
        expect(Object.keys(specs).sort()).toEqual(files.sort())
    })

    it.each(lessons)('%s has no line over 80 columns', (lesson) => {
        const files = [...Object.values(startOf(lesson)), ...Object.values(changesOf(lesson))]
        const lines = files.flatMap((text) => text.split('\n'))
        expect(lines.filter((line) => line.length > 80)).toEqual([])
    })

    it.each(lessons)('%s has few files, and they are where the editor can show them', (lesson) => {
        const start = startOf(lesson)
        const paths = Object.keys(start)
        expect(paths).toContain('App.vue')
        expect(paths.length).toBeLessThanOrEqual(5)
        for (const path of paths) {
            // One folder at most. The project around the lesson has a `main.ts` already
            expect(path).toMatch(/^([a-z][\w-]*\/)?(?!main\.ts$)[A-Za-z][\w-]*\.(vue|ts|js|css)$/)
        }

        // The reader doesn't create files, so a solution has no new ones
        const changes = Object.entries(changesOf(lesson))
        expect(changes.length).toBeGreaterThan(0)
        expect(changes.length).toBeLessThanOrEqual(2)
        for (const [path, text] of changes) {
            expect(paths).toContain(path)
            expect(text, `${path} is the same as at the start`).not.toBe(start[path])
        }
    })

    it('open a file that they have, and lock only files that the reader leaves alone', () => {
        for (const track of learn.tracks) {
            for (const lesson of track.lessons as Lesson[]) {
                const id = `${track.id}/${lesson.folder}`
                const paths = Object.keys(solutionOf(id))
                expect(paths).toContain(lesson.open ?? 'App.vue')
                const locked = lesson.readonly ?? []
                expect(paths).toEqual(expect.arrayContaining(locked))
                expect(Object.keys(changesOf(id)).filter((path) => locked.includes(path))).toEqual(
                    [],
                )
            }
        }
    })
})
