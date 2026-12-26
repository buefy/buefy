import { describe, expect, it, vi } from 'vitest'

import { isRightToLeft } from './direction'

describe('isRightToLeft', () => {
    it('is false in a browser without the selector', () => {
        const element = document.createElement('div')
        vi.spyOn(element, 'matches').mockImplementation(() => {
            throw new DOMException('not a valid selector', 'SyntaxError')
        })
        expect(isRightToLeft(element)).toBe(false)
    })

    it('does not hide that it got no element', () => {
        // such as the `$el` of a component with a comment next to its root
        const text = document.createTextNode('') as unknown as Element
        expect(() => isRightToLeft(text)).toThrow(TypeError)
    })
})
