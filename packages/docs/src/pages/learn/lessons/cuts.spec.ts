/** Keeps the results on the landing page the same as those of the solutions. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { tracks } from '@/data/learn'
import type { LearnTrack } from '@/data/learn'

import { clean, makeCut } from './cuts'
import type * as testTrack from './testTrack'

/** Files that take the place of those in a solution. */
const files = vi.hoisted((): Record<string, string> => ({}))
vi.mock('./testTrack', async (load) => {
    const original = await load<typeof testTrack>()
    return {
        ...original,
        solutionOf: (lesson: string) => ({ ...original.solutionOf(lesson), ...files }),
    }
})

const FILE = '../../../data/learn-cuts.json'
const written = tracks.filter(({ ready }) => ready)

beforeEach(() => void vi.useFakeTimers())
afterEach(() => {
    vi.useRealTimers()
    for (const file of Object.keys(files)) delete files[file]
})

// Builds the app of every track, which can take long on a busy machine
it('are those of the solutions', async () => {
    const cuts: Record<string, string> = {}
    for (const track of written) cuts[track.id] = await makeCut(track)
    await expect(
        `${JSON.stringify(cuts, null, 4)}\n`,
        'src/data/learn-cuts.json is out of date. Run `npm -w docs run generate:learn-cuts`',
    ).toMatchFileSnapshot(FILE)
}, 60_000)

describe('the generator', () => {
    const broken = (cut: Partial<LearnTrack>) => makeCut({ ...written[0], ...cut })

    it('asks for a cut when a track has none', async () => {
        await expect(broken({ cut: undefined })).rejects.toThrow(
            `The track "${written[0].id}" is ready, but has no \`cut\` in learn.json`,
        )
    })

    it('says what it does not find', async () => {
        await expect(broken({ cut: { pick: ['.no-such'] } })).rejects.toThrow('.no-such')
        await expect(broken({ cut: { pick: ['h1'], drop: ['.gone'] } })).rejects.toThrow('.gone')
        await expect(broken({ cut: { lesson: 'gone', pick: ['h1'] } })).rejects.toThrow('lesson')
    })

    const elementOf = (html: string) => {
        const root = document.createElement('div')
        root.innerHTML = html
        return root
    }

    it.each([
        '<script>run()</script>',
        '<p><img src="x"></p>',
        '<svg></svg>',
        '<p onclick="run()">Text</p>',
        '<a href="https://example.com">Text</a>',
        '<a href="//example.com">Text</a>',
        '<a href=" javascript:run()">Text</a>',
        '<p style="background: url(/a.png)">Text</p>',
        '<p style="background: u\\72l(/a.png)">Text</p>',
        '<form action="/a">Text</form>',
        '<input placeholder="Text">',
    ])('refuses %s', (html) => {
        expect(() => clean(elementOf(html))).toThrow('must not have')
    })

    it('keeps only what a picture needs', () => {
        const root = elementOf('<p id="a" class="b" aria-live="off" data-v-1>Text<!--v-if--></p>')
        clean(root)
        expect(root.innerHTML).toBe('<p class="b">Text</p>')
    })

    const ATTACK = '<img src=x onerror=run()>'

    it('keeps a value of a theme inside its attribute', async () => {
        files['App.vue'] = '<template><p>Text</p></template>'
        files['theme.css'] = `:root {\n    --evil: '">${ATTACK}';\n}\n`
        const root = elementOf(await broken({ cut: { pick: ['p'], themes: 'theme.css' } }))
        expect(root.querySelector('img')).toBeNull()
        const halves = [...root.querySelectorAll('[data-theme]')]
        expect(halves.map((half) => half.getAttribute('style'))).toEqual(
            Array(2).fill(`--evil: '">${ATTACK}'`),
        )
    })

    it.each(['xmp', 'noembed', 'noframes', 'noscript', 'plaintext'])(
        'refuses text in <%s>, which could come back as elements',
        async (name) => {
            files['App.vue'] =
                `<script setup>const text = '</${name}>${ATTACK}'</script>` +
                `<template><div class="a"><component :is="'${name}'">{{ text }}</component></div></template>`
            await expect(broken({ cut: { pick: ['.a'] } })).rejects.toThrow(
                `must not have <${name}>`,
            )
        },
    )

    it('refuses HTML that a browser would read as something else', async () => {
        files['App.vue'] =
            '<script setup>const Outer = "p"</script>' +
            '<template><component :is="Outer" class="a"><div>Text</div></component></template>'
        await expect(broken({ cut: { pick: ['.a'] } })).rejects.toThrow('would change this result')
    })
})
