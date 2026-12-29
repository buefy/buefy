import { beforeEach, describe, expect, it, vi } from 'vitest'

import { findPlace, focusPageTitle, keepPlace, untilLongEnough, untilSteady } from './focus'

const hidden = (element: Element) => !!element.closest('[hidden]')

// jsdom has no layout
beforeEach(() => {
    vi.spyOn(Element.prototype, 'getClientRects').mockImplementation(function (this: Element) {
        return (hidden(this) ? [] : [{}]) as unknown as DOMRectList
    })
    document.body.innerHTML = `
        <main id="main-content" tabindex="-1"><h1>Title</h1><h2 id="here">Here</h2></main>`
})
const add = (html: string) => document.querySelector('main')!.insertAdjacentHTML('beforeend', html)

describe('findPlace', () => {
    it('finds what is there at once', async () => {
        expect((await findPlace('#here'))?.textContent).toBe('Here')
        expect(await findPlace('')).toBeNull()
        expect(await findPlace('#code=abc')).toBeNull()
    })

    it('waits for a part of the page that comes later', async () => {
        setTimeout(() => add('<h2 id="late">Late</h2>'), 100)
        expect((await findPlace('#late'))?.textContent).toBe('Late')
    })

    it('opens the tab that hides it', async () => {
        add(`<a id="tab">Tab</a>
            <div>
                <div id="last">Last</div>
                <div role="tabpanel" aria-labelledby="tab" hidden><p id="row">Row</p></div>
            </div>`)
        document.getElementById('tab')!.addEventListener('click', () => {
            document.querySelector('[role=tabpanel]')!.removeAttribute('hidden')
            // As with an animation, during which both take up room
            setTimeout(() => (document.getElementById('last')!.hidden = true), 100)
        })
        expect((await findPlace('#row'))?.textContent).toBe('Row')
        expect(document.getElementById('last')!.hidden).toBe(true)
    })

    it('gives up when another page opens', async () => {
        setTimeout(() => history.pushState(null, '', '#other'), 50)
        const start = performance.now()
        expect(await findPlace('#gone')).toBeNull()
        expect(performance.now() - start).toBeLessThan(1000)
    })
})

describe('untilSteady', () => {
    const place = () => document.getElementById('here')!
    const moveTo = (tops: number[]) =>
        vi
            .spyOn(place(), 'getBoundingClientRect')
            .mockImplementation(
                () => ({ top: tops.length > 1 ? tops.shift() : tops[0] }) as DOMRect,
            )

    it('waits until the place no longer moves', async () => {
        const read = moveTo([124, 110, 100])
        await untilSteady(place())
        expect(read).toHaveBeenCalledTimes(4)
    })

    it('waits for a margin that did not start to change yet', async () => {
        const read = moveTo([100])
        const running = [
            [{ transitionProperty: 'margin-bottom' }],
            [{ transitionProperty: 'color' }],
        ]
        const getAnimations = vi.fn(() => (running.length > 1 ? running.shift() : running[0]))
        Object.assign(document, { getAnimations })
        await untilSteady(place())
        Reflect.deleteProperty(document, 'getAnimations')
        expect(read).toHaveBeenCalledTimes(3)
    })

    it('gives up when the place never stops', async () => {
        let top = 0
        vi.spyOn(place(), 'getBoundingClientRect').mockImplementation(
            () => ({ top: top++ }) as DOMRect,
        )
        await untilSteady(place())
        expect(top).toBe(30)
    })
})

it('puts the focus on the place, or else on the title', async () => {
    await focusPageTitle('#here')
    expect(document.activeElement?.textContent).toBe('Here')
    await focusPageTitle('')
    expect(document.activeElement?.textContent).toBe('Title')
})

it('keeps the focus on the title until the place is there', async () => {
    const focused = () => document.activeElement?.textContent
    const done = focusPageTitle('#late')
    await vi.waitFor(() => expect(focused()).toBe('Title'))
    add('<h2 id="late">Late</h2>')
    await done
    expect(focused()).toBe('Late')
})

describe('untilLongEnough', () => {
    it.each([
        ['waits for the rest of the page', 0, true],
        ['gives up when the reader has scrolled', 50, false],
    ])('%s', async (_, scrollY, isFree) => {
        const height = vi.spyOn(document.documentElement, 'scrollHeight', 'get')
        height.mockReturnValue(1000)
        let isDone = false
        const waiting = untilLongEnough(3000).finally(() => (isDone = true))
        await new Promise((resolve) => setTimeout(resolve, 60))
        expect(isDone).toBe(false)
        if (scrollY) vi.stubGlobal('scrollY', scrollY)
        else height.mockReturnValue(5000)
        expect(await waiting).toBe(isFree)
        vi.unstubAllGlobals()
        height.mockRestore()
    })
})

describe('keepPlace', () => {
    it.each([
        ['scrolls again when the fonts have loaded', 500, 1],
        ['leaves a reader alone who has scrolled meanwhile', 900, 0],
    ])('%s', async (_, scrollY, times) => {
        const place = document.getElementById('here')!
        place.scrollIntoView = vi.fn()
        let load = () => {}
        const ready = new Promise<void>((resolve) => (load = resolve))
        Object.assign(document, { fonts: { ready } })
        vi.stubGlobal('scrollY', 500)
        const done = keepPlace(place)
        await new Promise((resolve) => setTimeout(resolve, 100))
        expect(place.scrollIntoView).not.toHaveBeenCalled()
        vi.stubGlobal('scrollY', scrollY)
        load()
        await done
        expect(place.scrollIntoView).toHaveBeenCalledTimes(times)
        Reflect.deleteProperty(document, 'fonts')
        vi.unstubAllGlobals()
    })
})
