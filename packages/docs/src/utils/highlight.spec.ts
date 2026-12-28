// @vitest-environment node
import { describe, expect, it } from 'vitest'

import hljs from './highlight'

const sources = import.meta.glob<string>('../**/*.vue', {
    query: '?raw',
    import: 'default',
    eager: true,
})

/** The languages of all `<CodeView>` in a file. Without `lang` it shows HTML. */
function codeLanguages(source: string): string[] {
    return [...source.matchAll(/<(?:CodeView|code-view)\b[^>]*>/g)].map(
        ([tag]) => /\slang="([^"]+)"/.exec(tag)?.[1] ?? 'html',
    )
}

describe('highlight', () => {
    it('knows the languages of all code blocks', () => {
        const used = new Set(Object.values(sources).flatMap(codeLanguages))

        expect(used.size).toBeGreaterThan(5)
        expect([...used].filter((name) => !hljs.getLanguage(name))).toEqual([])
    })

    it('has no code block with a computed language, which the test above would miss', () => {
        const pages = Object.entries(sources).filter(([, source]) =>
            /<(?:CodeView|code-view)\b[^>]*\s:lang=/.test(source),
        )
        expect(pages.map(([file]) => file)).toEqual([])
    })

    it('colors the script and the style of a component', () => {
        const code = '<script>const a = 1</script><style>a { color: red }</style>'
        const { value } = hljs.highlight(code, { language: 'html' })

        expect(value).toContain('<span class="hljs-keyword">const</span>')
        expect(value).toContain('<span class="hljs-attribute">color</span>')
    })
})
