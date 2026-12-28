import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { Certificate } from './certificate'
import { createCertificatePng } from './certificatePng'

const certificate: Certificate = {
    name: 'Ada',
    lessonCount: 2,
    track: 'Build a sign-up form',
    content: { builds: 'a form', covers: ['fields and labels'] },
    date: '27 December 2026',
    version: '3.5',
}
const style = { look: 'light', logo: '/assets/logo.png' } as const

/** The pictures that the browser was asked to read, as SVG. */
let sources: Blob[] = []
const revoked: string[] = []
/** Where the test for the font finds ink: our narrow letters end before the second place. */
let inkedPlaces: boolean[] = []
let decode = async () => {}

// jsdom reads no pictures and draws nothing. A browser test covers the real ones.
vi.stubGlobal(
    'Image',
    class {
        decode = () => decode()
    },
)
vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({ ok: true, blob: async () => new Blob(['x']) })),
)
Object.assign(URL, {
    createObjectURL: (blob: Blob) => `blob:${sources.push(blob)}`,
    revokeObjectURL: (url: string) => revoked.push(url),
})
Object.assign(SVGElement.prototype, { getComputedTextLength: () => 100 })
const drawImage = vi.fn()
Object.assign(HTMLCanvasElement.prototype, {
    getContext: () => ({
        drawImage,
        getImageData: (x: number) => ({ data: [0, 0, 0, inkedPlaces[x ? 1 : 0] ? 255 : 0] }),
    }),
    toBlob: (done: (blob: Blob) => void) => done(new Blob(['png'])),
})

const textOf = (blob: Blob) =>
    new Promise<string>((resolve) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result as string)
        reader.readAsText(blob)
    })

describe('createCertificatePng', () => {
    beforeEach(() => {
        sources = []
        revoked.length = 0
        inkedPlaces = [true, false]
        decode = async () => {}
        drawImage.mockClear()
    })

    it('makes one picture, in our font and with nothing from outside', async () => {
        await createCertificatePng(certificate, style)
        expect(sources).toHaveLength(1)
        const source = await textOf(sources[0])
        expect(source).toContain('DM Sans')
        const addresses = [...source.matchAll(/(?:href="|url\()([^")]*)/g)].map(([, url]) => url)
        expect(addresses.length).toBeGreaterThan(0)
        for (const url of addresses) expect(url).toMatch(/^data:/)
    })

    it.each([
        ['another font takes its place', [true, true]],
        ['no letter is there', [false, false]],
    ])('is laid out in the fonts of the system when %s', async (_, places) => {
        inkedPlaces = places
        await createCertificatePng(certificate, style)
        expect(sources).toHaveLength(2)
        expect(await textOf(sources[1])).not.toContain('DM Sans')
    })

    it('waits for a browser that reads the fonts late', async () => {
        inkedPlaces = [false, false]
        setTimeout(() => (inkedPlaces = [true, false]), 20)
        await createCertificatePng(certificate, style)
        expect(sources).toHaveLength(1)
    })

    it('gives the memory of each picture back, also after an error', async () => {
        inkedPlaces = [true, true]
        await createCertificatePng(certificate, style)
        expect(revoked).toEqual(['blob:1', 'blob:2'])
        decode = () => Promise.reject(new Error('unreadable'))
        await expect(createCertificatePng(certificate, style)).rejects.toThrow('unreadable')
        expect(revoked).toEqual(['blob:1', 'blob:2', 'blob:3'])
        // Nor does the place for measuring stay in the page
        expect(document.body.children).toHaveLength(0)
    })
})
