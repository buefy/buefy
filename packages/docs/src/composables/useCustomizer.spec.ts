import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const KEY = 'buefy-customizer'
const stored = new Map<string, string>()

/** Loads the site afresh, like opening a page. */
async function openSite() {
    vi.resetModules()
    document.documentElement.removeAttribute('style')
    document.head.innerHTML = ''
    const { applyStoredLook, useCustomizer } = await import('./useCustomizer')
    applyStoredLook()
    return useCustomizer()
}
const rootStyle = (name: string) => document.documentElement.style.getPropertyValue(name)

beforeEach(() => {
    stored.clear()
    vi.stubGlobal('localStorage', {
        getItem: (key: string) => stored.get(key) ?? null,
        setItem: (key: string, value: string) => void stored.set(key, value),
        removeItem: (key: string) => void stored.delete(key),
    })
})
afterEach(() => vi.unstubAllGlobals())

describe('useCustomizer', () => {
    it('stores the format that the docs of older versions read', async () => {
        const { setValue, setComponentVariable } = await openSite()
        setValue('primary', '#ff0000')
        setComponentVariable('table', '--bulma-table-checkbox-cell-width', ' 50px ')
        expect(JSON.parse(stored.get(KEY)!)).toEqual({
            values: {
                primary: '#ff0000',
                link: '#363636',
                info: '#3e8ed0',
                success: '#48c78e',
                warning: '#ffe08a',
                danger: '#f14668',
                radius: 4,
                sizeNormal: 1,
                speedSlow: 150,
                speedSlower: 250,
            },
            componentVarOverrides: { table: { '--bulma-table-checkbox-cell-width': '50px' } },
        })
    })

    it('applies what is stored without the panel', async () => {
        stored.set(
            KEY,
            JSON.stringify({
                values: { primary: '#ff0000', radius: 10 },
                componentVarOverrides: { table: { '--bulma-a': '1px' }, toast: { '--b': '2px' } },
            }),
        )
        const { toCss } = await openSite()
        expect(rootStyle('--bulma-primary-h')).toBe('0deg')
        expect(rootStyle('--bulma-primary-s')).toBe('100%')
        expect(rootStyle('--bulma-primary-l')).toBe('50%')
        expect(rootStyle('--bulma-radius')).toBe('10px')
        // Its default stays with the theme
        expect(rootStyle('--bulma-link-h')).toBe('')
        const css = '.b-table {\n  --bulma-a: 1px;\n}\n\n.notices {\n  --b: 2px;\n}'
        expect(document.head.textContent).toBe(css)
        expect(toCss()).toBe(
            ':root {\n  --bulma-primary-h: 0deg;\n  --bulma-primary-s: 100%;\n' +
                `  --bulma-primary-l: 50%;\n  --bulma-radius: 10px;\n}\n\n${css}`,
        )
    })

    it('reads the oldest format, and skips what it can not use', async () => {
        stored.set(KEY, JSON.stringify({ primary: '#00ff00', link: null, radius: 'big' }))
        const { values } = await openSite()
        expect(values).toMatchObject({ primary: '#00ff00', link: '#363636', radius: 4 })
    })

    it.each(['{', 'null', '1', '[]', '{"values":null}', '{"componentVarOverrides":{"a":null}}'])(
        'survives %s in the storage',
        async (broken) => {
            stored.set(KEY, broken)
            expect((await openSite()).values.primary).toBe('#7957d5')
        },
    )

    it('keeps stored numbers in the range of their slider, and colors that are texts', async () => {
        const stale = { primary: ['#ff0000'], radius: 900, sizeNormal: 0, speedSlow: -5 }
        stored.set(KEY, JSON.stringify({ values: stale }))
        const { values } = await openSite()
        expect(values).toMatchObject({
            primary: '#7957d5',
            radius: 20,
            sizeNormal: 0.75,
            speedSlow: 0,
        })
    })

    it('takes only stored variables that change nothing else', async () => {
        const override = (component: string, name: string, value: unknown) =>
            JSON.stringify({ componentVarOverrides: { [component]: { [name]: value } } })
        for (const broken of [
            override('table', '--a', '1px} body { display: none'),
            override('table', '--a', 5),
            override('table', 'display', 'none'),
            override('table', '--a: 0} body{display', 'none'),
            override('x{} body', '--display', 'none'),
        ]) {
            stored.set(KEY, broken)
            await openSite()
            expect(document.head.textContent).toBe('')
        }
        stored.set(KEY, override('constructor', '--a', '1px'))
        await openSite()
        expect(document.head.textContent).toBe('.b-constructor {\n  --a: 1px;\n}')
    })

    it.each([
        '50px}',
        '1px; color: red',
        'calc(1px',
        '1px)',
        '(1px]',
        '"a',
        "it's",
        '1px /*',
        '\\',
    ])('does not take %s as a value', async (value) => {
        const { setComponentVariable } = await openSite()
        expect(setComponentVariable('table', '--a', '1px')).toBe(true)
        expect(setComponentVariable('table', '--a', value)).toBe(false)
        expect(document.head.textContent).toContain('--a: 1px;')
    })

    it.each([
        'calc((1px + 2px) * 2)',
        'var(--b, "a(")',
        '[full] 1px',
        '#fff',
        '0 0 1px rgb(0 0 0 / 5%)',
    ])('takes %s as a value', async (value) => {
        const { setComponentVariable } = await openSite()
        expect(setComponentVariable('table', '--a', value)).toBe(true)
        expect(document.head.textContent).toContain(`--a: ${value};`)
    })

    it('forgets everything with a reset', async () => {
        const { setValue, setComponentVariable, reset, toCss } = await openSite()
        setValue('primary', '#ff0000')
        setComponentVariable('table', '--bulma-a', '1px')
        reset()
        await Promise.resolve()
        expect(stored.size).toBe(0)
        expect(rootStyle('--bulma-primary-h')).toBe('')
        expect(document.head.children).toHaveLength(0)
        expect(toCss()).toBe('/* No customizations applied */')
    })
})
