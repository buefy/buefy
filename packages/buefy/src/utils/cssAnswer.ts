import { normalizeClass, warn } from 'vue'

import type { CssAdapter, CssPart } from './cssAdapter'
import { cssHook } from './cssHook'

/**
 * No adapter can take these away: every name that starts with `b-`, which is Buefy's own, and
 * `animation-content`, by which a Tooltip finds the modal around it.
 */
const KEPT = /^(b-.+|animation-content)$/

const isTone = (name: string) => name === 'light' || name === 'dark'

function readState(raw: Record<string, unknown>) {
    const state: Record<string, unknown> = {}
    for (const key in raw) {
        const value = raw[key]
        if (typeof value === 'boolean') {
            state[key] = value
            continue
        }
        const names = normalizeClass(value)
            .split(/\s+/)
            .map((name) => name.replace(/^is-/, ''))
        // `is-light` alone is a color too
        const main = names.find((name) => !isTone(name)) ?? names[0]
        state[key] = main || undefined
        if (key === 'type') state.tone = names.find((name) => isTone(name) && name !== main)
    }
    return state
}

/** Not for each app, because a server makes one for each request. */
let hasWarned = false

const listOf: typeof cssHook.listOf = (cssAdapter) => {
    // a list may have empty places, as `[dark && darkAdapter, adapter]` has
    const list = (Array.isArray(cssAdapter) ? cssAdapter : [cssAdapter]).filter(Boolean)
    const adapters = list.filter((adapter) => typeof adapter === 'function')
    if (adapters.length < list.length && !hasWarned) {
        hasWarned = true
        // Vue only prints this in development
        warn('The `cssAdapter` option has to be a function or a list of functions.')
    }
    return adapters.length > 0 ? adapters : undefined
}

const answerFor: typeof cssHook.answer = (adapters, name, classes, getState, appClass) => {
    const part = typeof name === 'string' ? { name, classes: null, state: null } : name
    const own = normalizeClass([classes, part.classes]).split(/\s+/).filter(Boolean)
    const state = readState(Object.assign({}, getState?.(), part.state) as Record<string, unknown>)
    const request = {
        name: part.name,
        state,
        classes: own,
    } as unknown as CssPart
    let answer: ReturnType<CssAdapter>
    for (const adapter of adapters) {
        answer = adapter(request)
        if (answer != null) break
    }
    // an element that never had a class gets no empty `class` either
    if (answer == null && !classes) return appClass
    return [answer == null ? own : [own.filter((item) => KEPT.test(item)), answer], appClass]
}

/**
 * Gives `buefyClass()` what it needs for the `cssAdapter` option, see `cssHook.ts`. Like
 * `enableIconDrawing()`, every function that sets options calls it, and calling it again changes
 * nothing.
 */
export const enableCssAdapters = () => {
    cssHook.listOf = listOf
    cssHook.answer = answerFor
}
