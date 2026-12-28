// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'

// Compiles the library before the first test, because a hook that does it can time out
import '../index'

type Library = typeof import('../index')

describe('options on a server', () => {
    let library: Library

    // like a server that has just started
    beforeEach(async () => {
        vi.resetModules()
        library = await import('../index')
    })

    const Icon = { render: () => h(library.BIcon, { icon: 'home' }) }

    it('do not reach code without an app', () => {
        library.ConfigProgrammatic.setOptions({ defaultLocale: 'en' })
        createSSRApp({}).use(library, { defaultLocale: 'de', defaultIconPack: 'fas' })
        const options = library.ConfigProgrammatic.getOptions()
        expect(options.defaultLocale).toBe('en')
        expect(options.defaultIconPack).toBe('mdi')
    })

    it('do not reach an app without Buefy', async () => {
        createSSRApp({}).use(library, { defaultIconPack: 'fas' })
        expect(await renderToString(createSSRApp(Icon))).toContain('mdi-home')
    })

    it('do not reach the next request when they are changed later', async () => {
        const first = createSSRApp(Icon).use(library)
        first.config.globalProperties.$buefy.config.setOptions({ defaultIconPack: 'fas' })
        const second = createSSRApp(Icon).use(library)
        expect(await renderToString(first)).toContain('fas fa-home')
        expect(await renderToString(second)).toContain('mdi-home')
    })

    it('of ConfigProgrammatic reach every app', async () => {
        const before = createSSRApp(Icon).use(library)
        library.ConfigProgrammatic.setOptions({ defaultIconPack: 'fas' })
        const after = createSSRApp(Icon).use(library)
        const html = await Promise.all(
            [before, after, createSSRApp(Icon)].map((app) => renderToString(app)),
        )
        html.forEach((text) => expect(text).toContain('fas fa-home'))
    })

    it('of an app reach a function that a template calls', async () => {
        const text = (color: string) =>
            renderToString(
                createSSRApp({
                    render: () => h(library.BColorpicker, { modelValue: '#ff0000' }),
                }).use(library, { defaultColorFormatter: () => color }),
            )
        expect(await text('red of A')).toContain('red of A')
        expect(await text('red of B')).toContain('red of B')
    })

    // the way of the Nuxt module, which registers the components itself (#4717)
    it('of BuefyOptions stay in their request', async () => {
        const request = async (n: number) => {
            const app = createSSRApp({
                async setup() {
                    await new Promise((resolve) => setTimeout(resolve, 5 * (4 - n)))
                    return () => [h(Icon), h(library.BPagination, { total: 50 })]
                },
            })
            app.use(library.BuefyOptions, {
                defaultIconPack: `pack${n}`,
                defaultPaginationAriaNextLabel: `next ${n}`,
            })
            await new Promise((resolve) => setTimeout(resolve, 5 * n))
            app.use(library.Toast)
            return await renderToString(app)
        }
        const html = await Promise.all([1, 2, 3].map(request))
        html.forEach((text, index) => {
            expect(new Set(text.match(/pack\d|next \d/g))).toEqual(
                new Set([`pack${index + 1}`, `next ${index + 1}`]),
            )
        })
        expect(library.ConfigProgrammatic.getOptions().defaultIconPack).toBe('mdi')
    })
})
