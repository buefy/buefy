import { describe, expect, it, vi } from 'vitest'

import { getBodyPosition, opensUpward } from './menuPosition'

const element = (rect: { top: number; left?: number; width?: number; height: number }) => {
    const { top, left = 0, width = 0, height } = rect
    const el = document.createElement('div')
    vi.spyOn(el, 'getBoundingClientRect').mockReturnValue(new DOMRect(left, top, width, height))
    vi.spyOn(el, 'clientWidth', 'get').mockReturnValue(width)
    vi.spyOn(el, 'clientHeight', 'get').mockReturnValue(height)
    return el
}

describe('opensUpward', () => {
    // the window of jsdom is 768px high
    it.each([
        ['fits below', 100, 200, false],
        ['fits exactly', 528, 200, false],
        ['fits only above', 600, 200, true],
        ['fits nowhere, with more room below', 100, 700, false],
        ['fits nowhere, with more room above', 500, 700, true],
        ['is empty', 700, 0, false],
    ])('knows the side of a menu that %s', (_case, top, height, expected) => {
        expect(opensUpward(element({ top, height: 40 }), height)).toBe(expected)
    })
})

describe('getBodyPosition', () => {
    const trigger = element({ top: 300, left: 50, width: 80, height: 40 })
    const menu = element({ top: 0, width: 200, height: 150 })

    it.each([
        [{}, '340px', '50px'],
        [{ upward: true }, '150px', '50px'],
        [{ alignRight: true }, '340px', '-70px'],
        [{ upward: true, alignRight: true }, '150px', '-70px'],
    ])('places a menu with %o', (side, top, left) => {
        expect(getBodyPosition(trigger, menu, side)).toMatchObject({ top, left })
    })
})
