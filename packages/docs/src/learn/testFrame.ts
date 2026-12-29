/** Plays the pages in the frames of Learn, for their tests. */
import { vi } from 'vitest'

/** Leaves the event loop real, which messages between ports need. */
export const useFakeClock = () =>
    vi.useFakeTimers({
        toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance'],
    })

/** Waits for messages of ports. */
export async function until(isDone: () => unknown) {
    for (let i = 0; i < 1000 && !isDone(); i++) await new Promise((done) => setImmediate(done))
}

// The frames load nothing here, so a test says when one has loaded
const ignoreLoad = (event: Event) => event.isTrusted && event.stopImmediatePropagation()
document.addEventListener('load', ignoreLoad, true)

/** Lets the frame load. `connect` gets the port that its page would get. */
export function loadFrame(frame: HTMLIFrameElement, connect: (port: MessagePort) => void) {
    const { contentWindow } = frame
    contentWindow!.postMessage = (_: unknown, __: unknown, ports?: Transferable[]) =>
        connect(ports![0] as MessagePort)
    frame.dispatchEvent(new Event('load'))
}
