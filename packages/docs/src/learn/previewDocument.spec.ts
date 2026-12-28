import { describe, expect, it } from 'vitest'

import { PREVIEW_SANDBOX, previewDocument } from './previewDocument'
import { readReply } from './previewMessages'

const parse = (url: string) => new DOMParser().parseFromString(previewDocument(url), 'text/html')

describe('previewDocument', () => {
    it('never gives the code the rights of the site', () => {
        expect(PREVIEW_SANDBOX.split(' ').sort()).toEqual(['allow-forms', 'allow-scripts'])
    })

    it.each(['https://buefy.org/', 'https://buefy.org/next/', 'http://localhost:5173/v3.4/'])(
        'loads the runtime of its own version: %s',
        (url) => {
            const page = parse(url)
            const { imports } = JSON.parse(
                page.querySelector('script[type="importmap"]')!.textContent!,
            )
            expect(imports).toEqual({
                vue: `${url}learn-runtime/vue.js`,
                buefy: `${url}learn-runtime/buefy.js`,
            })
            const styles = [
                ...page.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'),
            ].map((link) => link.href)
            expect(styles).toEqual([
                `${url}learn-runtime/buefy.css`,
                `${url}learn-runtime/icons.css`,
            ])
        },
    )

    it('has a policy before anything that loads', () => {
        const page = parse('https://buefy.org/')
        const policy = page.querySelector('meta[http-equiv]')!
        expect(policy.compareDocumentPosition(page.querySelector('script, link')!)).toBe(
            Node.DOCUMENT_POSITION_FOLLOWING,
        )
        const content = policy.getAttribute('content')!
        expect(content).toContain("default-src 'none'")
        expect(content).toContain("form-action 'none'")
        expect(content).not.toMatch(/\*|https:(?!\/\/)|unsafe-eval/)
    })

    it('keeps its script in one piece', () => {
        const page = parse('https://buefy.org/')
        expect(page.querySelectorAll('script')).toHaveLength(2)
        expect(page.body.childElementCount).toBe(0)
    })
})

describe('readReply', () => {
    it.each([
        null,
        'pong',
        {},
        { type: 'toString' },
        { type: 'rendered' },
        { type: 'rendered', id: '1' },
        { type: 'problem', id: 1, kind: 'compile', message: 'x' },
        { type: 'problem', id: 1, kind: 'runtime', message: { html: 'x' } },
    ])('ignores %j', (data) => {
        expect(readReply(data)).toBeNull()
    })

    it('takes only what it knows, and shortens it', () => {
        const message = 'x'.repeat(9999)
        const reply = readReply({
            type: 'problem',
            id: 1,
            kind: 'runtime',
            message,
            html: 'y',
            place: 3,
        })
        expect(reply).toEqual({
            type: 'problem',
            id: 1,
            kind: 'runtime',
            message: message.slice(0, 2000),
            file: undefined,
            place: undefined,
        })
    })
})
