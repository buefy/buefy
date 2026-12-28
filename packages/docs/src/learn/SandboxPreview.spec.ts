import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import type { PreviewRequest } from './previewMessages'
import SandboxPreview from './SandboxPreview.vue'
import { loadFrame, until, useFakeClock } from './testFrame'

const modulesOf = (text: string) => [{ path: 'App.vue', parts: [text] }]

beforeEach(() => void useFakeClock())
afterEach(() => {
    vi.useRealTimers()
    document.body.replaceChildren()
})

const start = () =>
    mount(SandboxPreview, {
        attachTo: document.body,
        props: { modules: modulesOf('a'), css: '', session: 0, theme: 'light', title: 'Result' },
    })
type Preview = ReturnType<typeof start>

/** Plays a page that starts the first run, and answers nothing after that but pings. */
async function load(preview: Preview, answersPings = false) {
    loadFrame(preview.get('iframe').element, (port) => {
        let hangs = false
        port.onmessage = ({ data }: MessageEvent<PreviewRequest>) => {
            if (data.type === 'ping' && answersPings) port.postMessage({ type: 'pong' })
            if (hangs || data.type !== 'run') return
            hangs = true
            port.postMessage({ type: 'started', id: data.id })
            port.postMessage({ type: 'rendered', id: data.id })
        }
    })
    await until(() => preview.emitted('rendered'))
}

it('gives up on a frame that never loads', async () => {
    const preview = start()
    await vi.advanceTimersByTimeAsync(29_000)
    expect(preview.emitted('failure')).toBeUndefined()
    await vi.advanceTimersByTimeAsync(3000)
    expect(preview.emitted('failure')).toEqual([['unavailable', false]])
    expect(preview.find('iframe').exists()).toBe(false)
    // Its process may hang, so "Try again" needs a pause
    await preview.setProps({ session: 1 })
    expect(preview.find('iframe').exists()).toBe(false)
    await vi.advanceTimersByTimeAsync(1300)
    expect(preview.find('iframe').exists()).toBe(true)
})

it('waits before it replaces a frame that hung', async () => {
    const preview = start()
    await load(preview)
    await vi.advanceTimersByTimeAsync(4000)
    expect(preview.emitted('failure')).toEqual([['hung', false]])
    await preview.setProps({ modules: modulesOf('b'), session: 1 })
    expect(preview.find('iframe').exists()).toBe(false)
    await vi.advanceTimersByTimeAsync(1000)
    expect(preview.find('iframe').exists()).toBe(false)
    await vi.advanceTimersByTimeAsync(300)
    expect(preview.find('iframe').exists()).toBe(true)
})

it('says when the code has changed since the frame hung', async () => {
    const preview = start()
    await load(preview)
    await preview.setProps({ modules: modulesOf('b') })
    await vi.advanceTimersByTimeAsync(5000)
    expect(preview.emitted('failure')).toEqual([['hung', true]])
})

it('also waits when a frame is replaced before it is known that it hangs', async () => {
    const preview = start()
    loadFrame(preview.get('iframe').element, () => {})
    expect(preview.emitted('waiting')).toEqual([[true]])
    await preview.setProps({ modules: [] })
    expect(preview.emitted('waiting')).toEqual([[true], [false]])
    expect(preview.find('iframe').exists()).toBe(false)
    await vi.advanceTimersByTimeAsync(1300)
    expect(preview.find('iframe').exists()).toBe(true)
})

it('replaces a frame without a pause when it still answers', async () => {
    const preview = start()
    await load(preview, true)
    expect(preview.emitted('waiting')).toEqual([[true], [false]])
    const { element } = preview.get('iframe')
    await preview.setProps({ modules: [] })
    // The clock stands still
    await until(() => preview.get('iframe').element !== element)
    expect(preview.get('iframe').element).not.toBe(element)
    expect(preview.emitted('failure')).toBeUndefined()
})

it('finds a hang that began just before the frame is replaced', async () => {
    const preview = start()
    await load(preview)
    await preview.setProps({ modules: [] })
    expect(preview.emitted('failure')).toBeUndefined()
    await vi.advanceTimersByTimeAsync(300)
    expect(preview.emitted('failure')).toEqual([['hung', true]])
    expect(preview.find('iframe').exists()).toBe(false)
})

it('gives the frame no origin', () => {
    const sandbox = start().get('iframe').attributes('sandbox')
    expect(sandbox).toContain('allow-scripts')
    expect(sandbox).not.toContain('allow-same-origin')
})
