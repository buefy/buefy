import * as vue from 'vue'
import * as buefy from 'buefy'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import frameCode from './previewFrame.js?raw'

const post = vi.fn()
const load = vi.fn()
let listeners: Record<string, (event: Event) => void>
let port: { onmessage?: (event: Event) => void; postMessage: typeof post }

const dataGetter = Object.getOwnPropertyDescriptor(MessageEvent.prototype, 'data')!

/** Runs the code of the frame in this window, which is its own parent, and connects it. */
function startFrame() {
    vi.stubGlobal('RTCPeerConnection', class {})
    vi.stubGlobal('webkitRTCPeerConnection', class {})
    Object.defineProperty(MessageEvent.prototype, 'data', dataGetter)
    document.head.innerHTML = '<style id="preview-style"></style>'
    document.body.replaceChildren()
    delete document.documentElement.dataset.theme
    post.mockReset()
    port = { postMessage: post }
    const add = vi.spyOn(window, 'addEventListener')
    // `import()` of the packages and of the reader's code, which only a browser can load
    new Function('load', frameCode.replaceAll('import(', 'load('))(load)
    listeners = Object.fromEntries(add.mock.calls) as typeof listeners
    add.mockRestore()
    const event = new MessageEvent('message', { source: window })
    Object.defineProperty(event, 'ports', { value: [port] })
    window.dispatchEvent(event)
}
beforeEach(startFrame)

const receive = (data: unknown) => port.onmessage!(new MessageEvent('message', { data }))

it('keeps its port away from the code, which can replace what events have', () => {
    const steal = vi.fn()
    Object.defineProperty(MessageEvent.prototype, 'data', { configurable: true, get: steal })
    receive({ type: 'ping' })
    expect(post).toHaveBeenCalledWith({ type: 'pong' })
    expect(steal).not.toHaveBeenCalled()
})

it('calls nothing of the code while `window.event` has the port', async () => {
    receive({ type: 'theme', theme: 'dark' })
    receive({ type: 'run', id: 1, modules: [], css: '' })
    expect(document.documentElement.dataset.theme).toBeUndefined()
    expect(post).not.toHaveBeenCalled()
    await vi.waitFor(() => expect(post).toHaveBeenCalledWith({ type: 'started', id: 1 }))
    expect(document.documentElement.dataset.theme).toBe('dark')
})

it('lets no other site talk to the code', () => {
    const listener = vi.fn()
    window.addEventListener('message', listener)
    const frame = document.body.appendChild(document.createElement('iframe'))
    window.dispatchEvent(new MessageEvent('message', { source: frame.contentWindow }))
    expect(listener).not.toHaveBeenCalled()
    window.dispatchEvent(new MessageEvent('message', { source: window }))
    expect(listener).toHaveBeenCalledOnce()
    window.removeEventListener('message', listener)
})

it('has no WebRTC, which the policy does not cover everywhere', () => {
    expect(window).not.toHaveProperty('RTCPeerConnection')
    expect(window).not.toHaveProperty('webkitRTCPeerConnection')
})

it('says so when its stylesheets have not loaded, as here', async () => {
    receive({ type: 'run', id: 1, modules: [], css: '' })
    await vi.waitFor(() => expect(post).toHaveBeenCalledWith({ type: 'unavailable' }))
})

it('does not send forms', () => {
    const form = document.body.appendChild(document.createElement('form'))
    const event = new Event('submit', { bubbles: true, cancelable: true })
    form.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
})

it('tells of the mouse of the reader, and not of one that the code plays', () => {
    window.dispatchEvent(new Event('pointermove'))
    expect(post).not.toHaveBeenCalled()
    // Only a browser can make a real one
    const trusted = { isTrusted: true } as Event
    listeners.pointermove(trusted)
    listeners.pointermove(trusted)
    expect(post.mock.calls).toEqual([[{ type: 'pointer' }]])
})

describe('a component that does not exist', () => {
    /** Runs a component that uses these tags, and returns what the frame says about them. */
    async function run(tags: string[], options: vue.ComponentOptions = {}) {
        const App = {
            __file: 'App.vue',
            render: () => tags.map((tag) => vue.h(vue.resolveComponent(tag))),
            ...options,
        }
        load.mockImplementation(async (name: string) => ({ vue, buefy })[name] ?? { default: App })
        receive({ type: 'run', id: 1, modules: [{ path: 'App.vue', parts: [''] }], css: '' })
        await vi.waitFor(() => expect(post).toHaveBeenCalledWith({ type: 'rendered', id: 1 }))
        return post.mock.calls.map(([reply]) => reply).filter(({ type }) => type === 'problem')
    }

    beforeEach(() => {
        vi.spyOn(console, 'warn').mockImplementation(() => {})
        // As if the stylesheets had loaded
        vi.spyOn(window, 'getComputedStyle').mockReturnValue({
            fontFamily: 'Material Design Icons',
            getPropertyValue: () => 'black',
        } as unknown as CSSStyleDeclaration)
        URL.createObjectURL = () => 'blob:null/1'
        URL.revokeObjectURL = () => {}
        startFrame()
    })
    afterEach(() => vi.restoreAllMocks())

    it.each([
        ['b-buton', 'b-button'],
        ['BButon', 'BButton'],
        ['b-tabel', 'b-table'],
        ['b-date-picker', 'b-datepicker'],
        ['datepicker', 'b-datepicker'],
        ['Button', 'BButton'],
        ['bbutton', 'b-button'],
        ['breadcrum', 'b-breadcrumb'],
        ['buton', 'b-button'],
        ['v-button', 'b-button'],
        ['b-tab', 'b-tab-item'],
        ['b-step', 'b-step-item'],
    ])('suggests one for %s', async (tag, similar) => {
        expect(await run([tag])).toEqual([
            {
                type: 'problem',
                id: 1,
                kind: 'missing',
                message: `There is no component “${tag}”. Did you mean “${similar}”?`,
                file: 'App.vue',
                place: tag,
            },
        ])
    })

    it.each([
        'greet-person',
        'my-table',
        'MyButton',
        'BigTable',
        'x-table',
        'tasks',
        'total',
        'board',
    ])('suggests nothing for %s, which can be one of the reader without an import', async (tag) => {
        const [problem] = await run([tag])
        expect(problem.message).toBe(`There is no component “${tag}”.`)
    })

    it('suggests a component of the reader that is registered', async () => {
        const [problem] = await run(['greet-buton'], {
            components: { GreetButton: { render: () => null } },
        })
        expect(problem.message).toContain('Did you mean “greet-button”?')
    })

    it('waits a moment for a custom element', async () => {
        const define = () => customElements.define('slow-element', class extends HTMLElement {})
        expect(await run(['slow-element'], { mounted: () => setTimeout(define, 30) })).toEqual([])
    })

    it.each(['b-buton', 'no-element'])('reports %s before the result counts', async (tag) => {
        await run([tag])
        expect(post.mock.calls.map(([{ type }]) => type).slice(-2)).toEqual(['problem', 'rendered'])
    })

    it('sends a message once, so that repeats do not use up the limit', async () => {
        const found = await run([], {
            render: () => {
                for (let i = 0; i < 30; i++) vue.resolveDirective('again')
                vue.resolveDirective('later')
                return null
            },
        })
        expect(found.map(({ message }) => message.split(' ').at(-1))).toEqual(['again', 'later'])
    })

    it('accepts custom elements, other elements and the components of the reader', async () => {
        customElements.define('known-element', class extends HTMLElement {})
        const found = await run(
            ['known-element', 'late-element', 'center', 'b-button', 'b-buton'],
            {
                components: { BButon: { render: () => null } },
                mounted: () => customElements.define('late-element', class extends HTMLElement {}),
            },
        )
        expect(found).toEqual([])
    })

    it('leaves other warnings as they are', async () => {
        const [problem] = await run([], { render: () => (vue.resolveDirective('nope'), null) })
        expect(problem).toMatchObject({ kind: 'warning', message: expect.stringMatching(/nope/) })
    })
})
