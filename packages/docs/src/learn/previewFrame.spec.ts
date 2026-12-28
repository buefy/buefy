import { beforeEach, expect, it, vi } from 'vitest'

import frameCode from './previewFrame.js?raw'

const post = vi.fn()
let listeners: Record<string, (event: Event) => void>
let port: { onmessage?: (event: Event) => void; postMessage: typeof post }

const dataGetter = Object.getOwnPropertyDescriptor(MessageEvent.prototype, 'data')!

/** Runs the code of the frame in this window, which is its own parent, and connects it. */
beforeEach(() => {
    vi.stubGlobal('RTCPeerConnection', class {})
    vi.stubGlobal('webkitRTCPeerConnection', class {})
    Object.defineProperty(MessageEvent.prototype, 'data', dataGetter)
    document.head.innerHTML = '<style id="preview-style"></style>'
    document.body.replaceChildren()
    delete document.documentElement.dataset.theme
    post.mockReset()
    port = { postMessage: post }
    const add = vi.spyOn(window, 'addEventListener')
    new Function(frameCode)()
    listeners = Object.fromEntries(add.mock.calls) as typeof listeners
    add.mockRestore()
    const event = new MessageEvent('message', { source: window })
    Object.defineProperty(event, 'ports', { value: [port] })
    window.dispatchEvent(event)
})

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
