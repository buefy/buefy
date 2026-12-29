import { createCompiler } from './compileSfc'
import type { CompilerReply, CompilerRequest } from './compilerClient'

/**
 * The code inside the frame that compiles. `runtimePlugin.ts` packs it into one file, because
 * nothing else of the docs may load it: a compiler that evaluates what it reads, as that of Vue
 * does with constants, would do so with the rights of the page.
 */
const compile = createCompiler()

window.addEventListener('message', function connect({ source, ports: [port] }) {
    if (source !== window.parent || !port) return
    window.removeEventListener('message', connect)
    const send = (reply: CompilerReply) => port.postMessage(reply)
    port.onmessage = async ({ data: { id, files } }: MessageEvent<CompilerRequest>) => {
        try {
            send({ type: 'result', id, result: await compile(files) })
        } catch (error) {
            send({ type: 'failed', id, message: String(error) })
        }
    }
    send({ type: 'ready' })
})
