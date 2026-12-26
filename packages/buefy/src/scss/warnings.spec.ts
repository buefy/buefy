// @vitest-environment node
import { fileURLToPath } from 'node:url'
import { compile } from 'sass'
import { expect, it } from 'vitest'

it('causes no Sass warnings in the files of Buefy', () => {
    const files: string[] = []
    const entry = fileURLToPath(new URL('./buefy.scss', import.meta.url))
    compile(entry, {
        loadPaths: [fileURLToPath(new URL('../../../../node_modules', import.meta.url))],
        // Sass stops after a few warnings of a kind otherwise, and Bulma causes some too
        verbose: true,
        logger: { warn: (_, { span }) => files.push(span?.url?.pathname ?? 'unknown') },
    })
    expect(files.filter((file) => !file.includes('/node_modules/bulma/'))).toEqual([])
}, 30_000)
