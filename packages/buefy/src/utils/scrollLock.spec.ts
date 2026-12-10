import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { lockScroll, unlockScroll } from '@utils/scrollLock'

const html = document.documentElement

describe('scrollLock', () => {
    let scrollTop: number

    beforeEach(() => {
        // jsdom has no layout, so back scrollTop by a plain value
        scrollTop = 0
        Object.defineProperty(html, 'scrollTop', {
            configurable: true,
            get: () => scrollTop,
            set: (value: number) => {
                scrollTop = value
            },
        })
    })

    afterEach(() => {
        delete (html as { scrollTop?: number }).scrollTop
    })

    it.each([
        ['clip', html, 'is-clipped'],
        ['clip-touch', html, 'is-clipped-touch'],
        ['keep', document.body, 'is-noscroll'],
    ] as const)('keeps the %s lock until the last holder releases it', (mode, el, cls) => {
        lockScroll(mode)
        lockScroll(mode)
        expect(el.classList.contains(cls)).toBe(true)

        unlockScroll(mode)
        expect(el.classList.contains(cls)).toBe(true)

        unlockScroll(mode)
        expect(el.classList.contains(cls)).toBe(false)
    })

    it('ignores a release without a lock', () => {
        unlockScroll('clip')
        lockScroll('clip')
        expect(html.classList.contains('is-clipped')).toBe(true)
        unlockScroll('clip')
        expect(html.classList.contains('is-clipped')).toBe(false)
    })

    it('keeps the modes independent', () => {
        lockScroll('clip')
        lockScroll('keep')
        unlockScroll('keep')
        expect(html.classList.contains('is-clipped')).toBe(true)
        expect(document.body.classList.contains('is-noscroll')).toBe(false)
        unlockScroll('clip')
        expect(html.classList.contains('is-clipped')).toBe(false)
    })

    it('restores the scroll position saved by the first keep lock', () => {
        scrollTop = 120
        lockScroll('keep')
        expect(document.body.style.top).toBe('-120px')

        // the locked page reports 0, which a second lock must not save
        scrollTop = 0
        lockScroll('keep')
        expect(document.body.style.top).toBe('-120px')

        unlockScroll('keep')
        expect(scrollTop).toBe(0)
        expect(document.body.style.top).toBe('-120px')

        unlockScroll('keep')
        expect(scrollTop).toBe(120)
        expect(document.body.style.top).toBe('')
    })
})
