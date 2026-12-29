import learn from './learn.json'
import routes from './routes'
import type { Route } from './routes'

/** How far readers are, or `side` for a way that only some of them need. */
export type LearnLevel = 1 | 2 | 3 | 4 | 'side'

/**
 * Something that a reader does before the result is copied. The time runs on for a second after
 * each, so that a server has answered.
 */
export type CutAction = { click: string } | { fill: string; with: string }

/**
 * Which part of a finished result the landing page shows, as `npm run generate:learn-cuts` takes
 * it from the solution of a lesson. All parts are named by selectors.
 */
export interface LearnCut {
    /** Id of the lesson, if it isn't the last one. */
    lesson?: string
    do?: CutAction[]
    /** One element for each, side by side. They may be outside of the app, as a toast is. */
    pick: string[]
    /** What is left out of it, such as all rows of a table but three. */
    drop?: string[]
    /** Draws a line around it, for parts that touch the edge of a window. */
    frame?: boolean
    /** A stylesheet of the lesson with the look of the app. Shows the result in light and dark. */
    themes?: string
}

export interface LearnTrack {
    id: string
    title: string
    summary: string
    /** What readers can do afterwards, as a sentence that starts with "You can". */
    outcome: string
    /** What readers have at the end, as a sentence for the landing page. */
    shows: string
    /** What readers make, to go after "You build" and after "Built:". */
    builds: string
    /** Three or four things that the lessons teach. */
    covers: string[]
    /** `builds` in a few words. */
    short: string
    /** One of `areas`. Missing for a side path, which doesn't count for all of Learn. */
    area?: string
    icon: string
    level: LearnLevel
    /** Ids of tracks that are best done before. Nobody has to. */
    needs?: string[]
    /** `false` for a track that is only planned, which has no lessons yet. */
    ready: boolean
    /** Every track that is ready has one. */
    cut?: LearnCut
    lessons: {
        id: string
        folder: string
        minutes: number
        components: string[]
        open?: string
        readonly?: string[]
    }[]
}

export interface Lesson {
    /** `<track>/<lesson>`, as in the address. */
    id: string
    /** Folder of its files in `pages/learn/lessons`. */
    folder: string
    minutes: number
    /** Pages of the components that it uses. */
    components: Route[]
    /** The file that the editor shows first, if it isn't the app. */
    open?: string
    /** Files that the lesson gives and the reader only uses. */
    readonly?: string[]
    /** Its place in the track, from 1. */
    number: number
    track: LearnTrack
    title: string
    /** Name of its route. Links use it, so that the address can change. */
    page: string
}

export const tracks = learn.tracks as LearnTrack[]

/** The groups of tracks on the certificate for all of Learn, in this order. */
export const areas: Record<string, string> = {
    foundations: 'Foundations',
    forms: 'Forms',
    data: 'Data',
    layout: 'Layout and look',
    own: 'Your own',
}

/** Leaves out the side paths and what is only planned. */
export const findMainTracks = (tracks: LearnTrack[]) =>
    tracks.filter(({ ready, area }) => ready && area)
/** All of Learn. */
export const mainTracks = findMainTracks(tracks)
/** There is a certificate for all of Learn once it is more than one kind of work. */
export const hasAllOfLearn = new Set(mainTracks.map(({ area }) => area)).size > 1

/** All lessons, in the order of the tracks. */
export const lessons: Lesson[] = tracks.flatMap((track) =>
    track.lessons.map(({ id, folder, components, ...lesson }, index) => {
        const page = `learn/${track.id}/${id}`
        return {
            ...lesson,
            id: `${track.id}/${id}`,
            folder: `${track.id}/${folder}`,
            components: components.map((component) => routes[`documentation/${component}`]),
            number: index + 1,
            track,
            title: routes[page].title,
            page,
        }
    }),
)

export const lessonsOf = (track: LearnTrack) => lessons.filter((lesson) => lesson.track === track)

/**
 * The lessons that use a component, for the end of its page. Those that are most about it, by the
 * order in `learn.json`, come first.
 *
 * @param page - Name of the page's route, such as `documentation/table`.
 */
export function lessonsWith(page: string): Lesson[] {
    const place = ({ components }: Lesson) => components.indexOf(routes[page])
    return lessons
        .filter((lesson) => place(lesson) >= 0)
        .sort((a, b) => Math.min(place(a), 1) - Math.min(place(b), 1))
}
