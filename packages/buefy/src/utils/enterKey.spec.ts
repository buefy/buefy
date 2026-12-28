import { describe, expect, it, vi } from 'vitest'

import { endEnter, startEnter } from './enterKey'

describe('enterKey', () => {
    const press = (type: string, input: HTMLElement) =>
        input.dispatchEvent(new KeyboardEvent(type, { key: 'Enter' }))

    it('has a single listener however often Enter is pressed', () => {
        const input = document.createElement('input')
        const ends: boolean[] = []
        input.addEventListener('keydown', startEnter)
        input.addEventListener('keyup', (event) => ends.push(endEnter(event)))
        const add = vi.spyOn(input, 'addEventListener')
        for (let i = 0; i < 3; i++) {
            press('keydown', input)
            press('keyup', input)
        }
        expect(ends).toEqual([true, true, true])
        // the browser adds the same function only once
        expect(new Set(add.mock.calls.map(([, listener]) => listener)).size).toBe(1)

        press('keydown', input)
        input.dispatchEvent(new FocusEvent('blur'))
        press('keyup', input)
        expect(ends[3]).toBe(false)
    })
})
