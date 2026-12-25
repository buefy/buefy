import { build } from 'vite'
import type { BrowserCommand } from 'vitest/node'

type Server = typeof import('./server')

let server: Promise<Server> | undefined

const buildServer = async (): Promise<Server> => {
    // a normal build, like the package. Vite compiles components differently for a server
    await build({
        configFile: 'vitest.config.mts',
        logLevel: 'warn',
        build: {
            target: 'esnext',
            lib: { entry: 'test-browser/server.ts', formats: ['es'], fileName: () => 'server.mjs' },
            outDir: 'node_modules/.server-render',
            minify: false,
            rollupOptions: { external: [/^vue($|\/)/] },
        },
        define: { 'process.env.NODE_ENV': '"development"' },
    })
    return import(/* @vite-ignore */ `${process.cwd()}/node_modules/.server-render/server.mjs`)
}

/** Renders a template in Node, where Buefy finds no `window`, like on a real server. */
const renderOnServer: BrowserCommand<[template: string]> = async (_context, template) => {
    server ??= buildServer()
    const { render } = await server
    // a server has handled other requests before, so a counter doesn't start at 0
    await render(template)
    return render(template)
}

export const commands = { renderOnServer }

declare module 'vitest/browser' {
    interface BrowserCommands {
        renderOnServer: (template: string) => Promise<string>
    }
}
