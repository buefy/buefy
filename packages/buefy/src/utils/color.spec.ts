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
})
