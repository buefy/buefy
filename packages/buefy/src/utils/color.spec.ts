// @vitest-environment node
import { describe, expect, it } from 'vitest'
import Color from '@utils/color'

describe('Color', () => {
    it('parse hex', () => {
        const red = Color.parse('#ff0000')
        const transparentBlue = Color.parse('#0000ff06')

        expect(red.$channels).toEqual(new Uint8Array([255, 0, 0, 255]))
        expect(transparentBlue.$channels).toEqual(new Uint8Array([0, 0, 255, 6]))
        expect(() => Color.parse('#1234567')).toThrow()
        expect(() => Color.parse('#123456789')).toThrow()
    })
    it('parse named color', () => {
        const lime = Color.parse('lime')
        const transparent = Color.parse('transparent')

        expect(lime.$channels).toEqual(new Uint8Array([0, 255, 0, 255]))
        expect(transparent.$channels).toEqual(new Uint8Array([0, 0, 0, 0]))
    })
    it('parse rgb', () => {
        const color = Color.parse('rgba(12, 34, 56, 0.16)')

        expect(color.$channels).toEqual(new Uint8Array([12, 34, 56, 40]))
    })

    it('parses numbers', () => {
        expect(Color.parse(0x336699).toString('hexa')).toBe('#336699ff')
        expect(Color.parse(0).toString('hexa')).toBe('#000000ff')
        expect(Color.parse(0xaa669980).toString('hexa')).toBe('#aa669980')
        expect(() => Color.parse(-1)).toThrow('Invalid color expression')
        expect(() => Color.parse(2 ** 32)).toThrow('Invalid color expression')
    })
    it('parses separate channels', () => {
        expect(Color.parse(1, 2, 3).$channels).toEqual(new Uint8Array([1, 2, 3, 255]))
        expect(Color.parse(1, 2, 3, 4).$channels).toEqual(new Uint8Array([1, 2, 3, 4]))
        expect(new Color(1, 2, 3, 0).$channels).toEqual(new Uint8Array([1, 2, 3, 0]))
    })
    it.each(['336699', '0x336699', '#336699'])('parses the digits of "%s" as hex', (text) => {
        expect(Color.parse(text).toString('hexa')).toBe('#336699ff')
    })
    it('parses an empty string as transparent', () => {
        expect(Color.parse('').$channels).toEqual(new Uint8Array(4))
    })
    it('keeps the saturation when the lightness is set', () => {
        const color = Color.fromHSL(120, 1, 0.5)
        color.lightness = 0.25
        expect(color.toString('hsl')).toBe('hsl(120deg, 100%, 25%)')
    })

    it('RGB getters', () => {
        const color = Color.parse('#1234')

        expect(color.red).toStrictEqual(0x11)
        expect(color.green).toStrictEqual(0x22)
        expect(color.blue).toStrictEqual(0x33)
        expect(color.alpha).toStrictEqual(0x44)
    })
    it('HSL getters', () => {
        const color = Color.fromRGB(255, 0, 0)

        expect(color.hue).toStrictEqual(0)
        expect(color.saturation).toStrictEqual(1)
        expect(color.lightness).toStrictEqual(0.5)
    })

    it('toString', () => {
        const transparentLime = Color.fromRGB(0, 255, 0, 0)

        expect(transparentLime.toString('hex')).toEqual('#00ff00')
        expect(transparentLime.toString('hexa')).toEqual('#00ff0000')
        expect(transparentLime.toString('rgb')).toEqual('rgb(0, 255, 0)')
        expect(transparentLime.toString('rgba')).toEqual('rgba(0, 255, 0, 0)')
        expect(transparentLime.toString('hsl')).toEqual('hsl(120deg, 100%, 50%)')
        expect(transparentLime.toString('hsla')).toEqual('hsla(120deg, 100%, 50%, 0)')

        expect(() => transparentLime.toString('throw')).toThrow(/^ColorTypeError:/)
    })

    it('parses the other hex prefixes and the short form', () => {
        for (const text of ['&hAA66cc', 'aa66cc', '#a6c']) {
            expect(Color.parse(text).toString('hexa')).toBe('#aa66ccff')
        }
        expect(() => Color.parseHex(123 as unknown as string)).toThrow(
            'Hex expression must be a string',
        )
        expect(() => Color.parseHex('#12345')).toThrow('Incorrect Hex expression length')
    })
    it('parses rgb without an alpha value as opaque', () => {
        expect(Color.parse('rgb(12, 34, 56)').$channels).toEqual(new Uint8Array([12, 34, 56, 255]))
    })
    it('rejects expressions it does not know', () => {
        expect(() => Color.parse('hsl(120, 100%, 50%)')).toThrow(
            'Color expression not implemented yet',
        )
        expect(() => Color.parse('not a color')).toThrow('Invalid color expression')
    })
    it('parses objects', () => {
        const source = Color.parse('#336699')
        const copy = Color.parse(source)
        expect(copy).not.toBe(source)
        expect(copy.toString('hexa')).toBe('#336699ff')

        expect(Color.parse({ red: 1, green: 2, blue: 3, alpha: 4 }).$channels).toEqual(
            new Uint8Array([1, 2, 3, 4]),
        )
        expect(Color.parse(null).$channels).toEqual(new Uint8Array(4))
    })
    it('creates a parsed color with `new`', () => {
        expect(new Color('#336699').toString()).toBe('#336699')
        expect(new Color().$channels).toEqual(new Uint8Array(4))
    })

    it('RGB setters clamp to a byte and ignore invalid values', () => {
        const color = Color.parse('#33669980')
        color.red = 300
        color.green = -5
        color.blue = 10
        color.alpha = 999
        expect(color.$channels).toEqual(new Uint8Array([255, 0, 10, 255]))

        color.red = color.green = color.blue = color.alpha = NaN
        expect(color.$channels).toEqual(new Uint8Array([255, 0, 10, 255]))
    })
    it('hue and saturation setters keep the other values and the alpha', () => {
        const color = Color.parse('#ff000080')
        color.hue = 120
        expect(color.toString('hexa')).toBe('#00ff0080')

        color.saturation = 0
        expect(color.toString('hexa')).toBe('#7f7f7f80')

        color.hue = color.saturation = color.lightness = NaN
        expect(color.toString('hexa')).toBe('#7f7f7f80')
    })

    it.each([
        [0, '#ff0000'],
        [60, '#ffff00'],
        [120, '#00ff00'],
        [180, '#00ffff'],
        [240, '#0000ff'],
        [300, '#ff00ff'],
    ])('converts hue %i to %s and back', (hue, hex) => {
        const color = Color.fromHSL(hue, 1, 0.5)
        expect(color.toString()).toBe(hex)
        expect(color.hue).toBe(hue)
    })
    it('wraps the hue and clamps the other HSL values', () => {
        expect(Color.fromHSL(-120, 2, 0.5).toString()).toBe('#0000ff')
        expect(Color.fromHSL(480, 1, 0.5).toString()).toBe('#00ff00')
        expect(Color.fromHSL(0, 1, 5, 7).toString('hexa')).toBe('#ffffffff')
    })
    it('rejects values that are not numbers', () => {
        expect(() => Color.fromHSL(NaN, 1, 1)).toThrow('Invalid arguments')
        expect(() => Color.fromRGB(NaN, 1, 1)).toThrow('Invalid arguments')
    })
    it('has no hue or saturation when it is gray', () => {
        const gray = Color.parse('#808080')
        expect(gray.hue).toBe(0)
        expect(gray.saturation).toBe(0)
    })

    it.each(['#010000', '#070000', '#fffefe', '#fefefe', '#010100', '#fffffe'])(
        'keeps saturation within [0, 1] for extreme dark and light color %s',
        (hex) => {
            const color = Color.parse(hex)
            expect(Number.isFinite(color.saturation)).toBe(true)
            expect(color.saturation).toBeGreaterThanOrEqual(0)
            expect(color.saturation).toBeLessThanOrEqual(1)
        },
    )
})
