import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { moveOffPage, moveToEnd } from './overlayBase'

describe('overlayBase', () => {
    let overlay: HTMLElement
    let box: HTMLElement

    beforeEach(() => {
        document.body.innerHTML = '<div id="box"><p></p></div><footer></footer>'
        box = document.querySelector<HTMLElement>('#box')!
        overlay = document.createElement('div')
    })

    afterEach(() => {
        document.body.innerHTML = ''
    })

    it('moves an overlay to the end of its container', () => {
        expect(moveToEnd(overlay, '#box')).toBe(box)
        expect(box.lastElementChild).toBe(overlay)
        box.append(document.createElement('p'))
        expect(moveToEnd(overlay, box)).toBe(box)
        expect(box.lastElementChild).toBe(overlay)
    })

    it.each([undefined, null, '', '#missing'])('uses the body for %j', (container) => {
        expect(moveToEnd(overlay, container)).toBe(document.body)
        expect(document.body.lastElementChild).toBe(overlay)
    })

    it('takes an overlay off the page, but leaves it a parent', () => {
        moveToEnd(overlay)
        moveOffPage(overlay)
        expect(overlay.isConnected).toBe(false)
        expect(overlay.parentElement).not.toBeNull()
    })
})
