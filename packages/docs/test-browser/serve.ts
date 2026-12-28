import { existsSync } from 'node:fs'
import { preview } from 'vite'
import type { TestProject } from 'vitest/node'

declare module 'vitest' {
    interface ProvidedContext {
        url: string
    }
}

/** Serves `dist`, or the site at `DOCS_URL`, such as one of the dev server. */
export default async function serve({ provide }: TestProject) {
    if (process.env.DOCS_URL) {
        provide('url', process.env.DOCS_URL)
        return
    }
    if (!existsSync('dist/index.html')) throw new Error('Build the docs first: npm run build')
    // Any free port, so that a server of somebody else is never tested by mistake
    const server = await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' })
    provide('url', server.resolvedUrls!.local[0])
    return () => server.close()
}
