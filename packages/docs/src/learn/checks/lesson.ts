import type { InjectionKey, Ref } from 'vue'

import type { Project } from '../project'

/** What the list of checks needs to know about its lesson. */
export interface CurrentLesson {
    title: string
    /** The lesson to go on with. Missing when the whole track is done. */
    next?: { title: string; page: string }
    /** Whether this lesson was the last open one of its track, or is the end of a finished one. */
    isEnd: boolean
    trackId: string
    /** Whether the reader has now done all of Learn. */
    isAllDone: boolean
    /** What readers have made at the end of the track. */
    builds: string
    /** The reader's own files as they are now. */
    getFiles: () => Project
    finish: () => void
}

/** From the page. Without it, as in the tests of the lessons, nothing is stored. */
export const LESSON: InjectionKey<CurrentLesson> = Symbol('lesson')
/** From the list to each of its checks, which adds itself. */
export const CHECKS: InjectionKey<Ref<boolean>[]> = Symbol('checks')
