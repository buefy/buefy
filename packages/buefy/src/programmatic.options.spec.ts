import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, isVNode, nextTick, reactive } from 'vue'

import {
    DialogProgrammatic,
    LoadingProgrammatic,
    ModalProgrammatic,
    NotificationProgrammatic,
    SnackbarProgrammatic,
    ToastProgrammatic,
} from './index'
import { part } from '../test-adapters/parts'

type Options = Record<string, unknown>
type Opened = { close: () => void }

const dialogs = new DialogProgrammatic()

/** Everything that opens a component from code, with the option that can be an array of VNodes. */
const entryPoints: [string, string, string | undefined, (options: Options) => unknown][] = [
    ['dialog.alert', part('dialog'), 'message', (options) => dialogs.alert(options)],
    ['dialog.confirm', part('dialog'), 'message', (options) => dialogs.confirm(options)],
    ['dialog.prompt', part('dialog'), 'message', (options) => dialogs.prompt(options)],
    ['loading.open', part('loading'), undefined, (o) => new LoadingProgrammatic().open(o)],
    ['modal.open', part('modal'), 'content', (o) => new ModalProgrammatic().open(o)],
    [
        'notification.open',
        part('notification'),
        'message',
        (o) => new NotificationProgrammatic().open(o),
    ],
    ['snackbar.open', part('snackbar'), 'message', (o) => new SnackbarProgrammatic().open(o)],
    ['toast.open', part('toast'), 'message', (o) => new ToastProgrammatic().open(o)],
]
const withContent = entryPoints.filter(([, , key]) => key) as [
    string,
    string,
    string,
    (options: Options) => unknown,
][]

/** Freezes everything that belongs to the app. Vue itself writes to VNodes when it mounts them. */
const deepFreeze = <T>(value: T): T => {
    if (typeof value === 'object' && value !== null && !isVNode(value)) {
        Object.values(value).forEach(deepFreeze)
        Object.freeze(value)
    }
    return value
}

const text = (selector: string) =>
    Array.from(document.querySelectorAll(selector), (el) => el.textContent)

describe('the options of a component opened from code', () => {
    let opened: Opened[] = []

    const show = async (open: (options: Options) => unknown, options: Options) => {
        const instance = open(options) as Opened
        opened.push(instance)
        await nextTick()
        return instance
    }

    /** Closes everything and waits until it is gone. JSDOM has no transitions to wait for. */
    const closeAll = async () => {
        opened.forEach((instance) => instance.close())
        opened = []
        await vi.runAllTimersAsync()
        document.body.innerHTML = ''
    }

    beforeEach(() => {
        vi.useFakeTimers()
    })

    afterEach(async () => {
        await closeAll()
        vi.useRealTimers()
    })

    it.each(entryPoints)('are not changed by %s()', async (_, selector, key, open) => {
        const options: Options = {
            props: { nested: { a: 1 } },
            events: { save: () => {} },
            inputAttrs: { value: 'typed', placeholder: 'Name', maxlength: 5 },
            customStyle: { color: 'red' },
            onClose: () => {},
            indefinite: true,
            queue: false,
        }
        if (key) options[key] = ['some ', h('b', 'content')]
        const before = { ...options }
        // changing a frozen object throws
        await show(open, deepFreeze(options))
        expect(document.querySelectorAll(selector)).toHaveLength(1)
        await closeAll()
        expect(options).toEqual(before)
    })

    it.each(withContent)('show an array each time with %s()', async (_, selector, key, open) => {
        const unmounted = vi.fn()
        const Child = defineComponent({ unmounted, render: () => h('i', 'component') })
        const options: Options = {
            [key]: ['text ', h('b', 'element '), h('p', [h(Child)])],
            indefinite: true,
            queue: false,
        }
        for (let time = 1; time <= 3; time++) {
            await show(open, options)
            expect(text(selector)).toEqual([expect.stringContaining('text element component')])
            await closeAll()
            expect(unmounted).toHaveBeenCalledTimes(time)
        }
    })

    it.each(withContent)(
        'show an array twice at once with %s()',
        async (_, selector, key, open) => {
            const options = { [key]: [h('b', 'hello')], indefinite: true, queue: false }
            const first = await show(open, options)
            await show(open, options)
            const hello = expect.stringContaining('hello')
            expect(text(`${selector} b`)).toEqual([hello, hello])
            opened.shift()
            first.close()
            await vi.runAllTimersAsync()
            expect(text(`${selector} b`)).toContainEqual(hello)
        },
    )

    it.each(withContent.filter(([name]) => /modal|confirm/.test(name)))(
        'update what %s() opened if they are reactive',
        async (_, selector, key, open) => {
            for (const content of ['text', [h('b', 'array')]]) {
                const options = reactive<Options>({ [key]: content, customClass: 'before' })
                await show(open, options)
                options.customClass = 'after'
                await nextTick()
                expect(document.querySelector(selector)!.className).toContain('after')
                expect(text(selector)[0]).toContain(content === 'text' ? 'text' : 'array')
                await closeAll()
            }
        },
    )

    it('replace an array with a text in an open modal if they are reactive', async () => {
        const options = reactive<Options>({ content: [h('b', 'array')] })
        await show((o) => new ModalProgrammatic().open(o), options)
        options.content = 'text'
        await nextTick()
        expect(text(part('modal'))).toEqual(['text'])
    })
})
