import { page } from 'vitest/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'

import { part, stateClass } from '../test-adapters/parts'
import { mount } from './mount'

const content = () => document.querySelector<HTMLElement>(part('tooltip.content'))!
const trigger = () => document.querySelector<HTMLElement>(part('tooltip.trigger'))!
const sides = ['top', 'bottom', 'left', 'right']
const side = () =>
    sides.find((name) => content().parentElement!.matches(part('tooltip', `position:${name}`)))

afterEach(async () => {
    document.documentElement.dir = ''
    await page.viewport(1200, 800)
})

const open = async (style: string, attributes: string) => {
    mount(`
        <div style="position: absolute; ${style}">
            <b-tooltip :animated="false" ${attributes}><b-button>A button</b-button></b-tooltip>
        </div>`)
    trigger().dispatchEvent(new MouseEvent('mouseenter'))
    await nextTick()
    await nextTick()
}
/** What is wrong with the place of the text, or nothing. */
const problems = () => {
    const { left, right, top, bottom, width } = content().getBoundingClientRect()
    const button = trigger().getBoundingClientRect()
    const isApart =
        right <= button.left || left >= button.right || bottom <= button.top || top >= button.bottom
    return Object.entries({
        hidden: width === 0,
        'cut off on the left': left < 0,
        'cut off on the right': right > document.documentElement.clientWidth,
        'cut off above': top < 0,
        'cut off below': bottom > window.innerHeight,
        'covers its trigger': !isApart,
    }).flatMap(([problem, isTrue]) => (isTrue ? problem : []))
}

const label = 'label="A label that is a little longer"'

describe.each(['ltr', 'rtl'])('an automatic tooltip, %s', (dir) => {
    describe.each(['', 'append-to-body', 'always', 'multilined'])('%s', (attributes) => {
        it.each([320, 360, 390])('stays on the screen at %ipx', async (width) => {
            document.documentElement.dir = dir
            await page.viewport(width, 600)
            await open('top: 200px; left: 80px', `${label} ${attributes}`)
            expect(problems()).toEqual([])
        })

        it.each([768, 1024, 1366])('keeps its side at %ipx if it fits', async (width) => {
            document.documentElement.dir = dir
            await page.viewport(width, 600)
            await open('top: 200px; left: 20px', `${label} ${attributes}`)
            expect(side()).toBe('right')
            expect(problems()).toEqual([])
        })
    })
})

it('opens below if it does not fit above', async () => {
    await page.viewport(320, 600)
    // nearest to the left, so it would open on the right
    const text = 'A text with quite a few words in it. '.repeat(5)
    await open('top: 95px; left: 90px', `multilined label="${text}"`)
    expect(side()).toBe('bottom')
    expect(problems()).toEqual([])
})

it('does not move what has scrolled to its end', async () => {
    mount(`
        <div id="scroller" style="height: 200px; width: 500px; overflow: auto">
            <div style="height: 600px"></div>
            <b-tooltip label="A text" position="is-auto" always>
                <button>A button</button>
            </b-tooltip>
        </div>`)
    await nextTick()
    const scroller = document.querySelector('#scroller')!
    // a side that makes the content higher
    for (const { classList } of [content().parentElement!, content()]) {
        classList.remove(...sides.map((name) => stateClass('tooltip', `position:${name}`)))
        classList.add(stateClass('tooltip', 'position:bottom'))
    }
    scroller.scrollTop = 9999
    const before = scroller.scrollTop
    trigger().dispatchEvent(new MouseEvent('mouseenter'))
    expect(scroller.scrollTop).toBe(before)
})

it('measures many tooltips without changing them', async () => {
    const changes: MutationRecord[] = []
    const observer = new MutationObserver((records) => changes.push(...records))
    const names = { attributes: true, attributeFilter: ['class'], subtree: true }
    observer.observe(document.body, names)
    mount(`<div style="padding: 200px 400px"><p v-for="i in 5" :key="i">
        <b-tooltip always label="A text"><button>A button</button></b-tooltip></p></div>`)
    changes.push(...observer.takeRecords())
    observer.disconnect()
    expect(changes.filter(({ type }) => type === 'attributes')).toEqual([])
})

it('keeps its side if it fits nowhere', async () => {
    await page.viewport(320, 600)
    await open('top: 5px; left: 5px', `label="${'A very long text. '.repeat(10)}"`)
    expect(side()).toBeDefined()
    expect(content().style.display).toBe('')
})

it('leaves a chosen side alone', async () => {
    await page.viewport(320, 600)
    await open('top: 200px; left: 80px', `${label} position="is-right"`)
    expect(side()).toBe('right')
})

it('changes its side in the body with the window', async () => {
    await page.viewport(1024, 600)
    await open('top: 200px; left: 80px', `${label} append-to-body`)
    expect(side()).toBe('right')
    await page.viewport(320, 600)
    await expect.poll(side).not.toBe('right')
    expect(problems()).toEqual([])
})

describe('a tooltip in the body', () => {
    const mountTooltip = async (attributes = '') => {
        await page.viewport(320, 600)
        mount(`
            <div style="position: absolute; top: 200px; left: 80px">
                <b-tooltip append-to-body ${label} ${attributes}>
                    <button>A button</button>
                </b-tooltip>
            </div>`)
        await nextTick()
    }

    it('is not measured while it is closed', async () => {
        await mountTooltip()
        const changes: string[] = []
        const observer = new MutationObserver((records) =>
            records.forEach(({ target }) => changes.push((target as Element).className)),
        )
        observer.observe(content(), { attributes: true, attributeFilter: ['style'] })
        window.dispatchEvent(new Event('resize'))
        await nextTick()
        observer.disconnect()
        expect(changes).toEqual([])
    })

    it('opens on the right side, and stays there while it fades', async () => {
        await mountTooltip()
        for (let i = 0; i < 2; i++) {
            trigger().dispatchEvent(new MouseEvent('mouseenter'))
            await nextTick()
            await nextTick()
            expect(side()).toBe('top')
            expect(problems()).toEqual([])
            trigger().dispatchEvent(new MouseEvent('mouseleave'))
            await nextTick()
            await nextTick()
            expect(side()).toBe('top')
            window.dispatchEvent(new Event('resize'))
            await nextTick()
            expect(side()).toBe('top')
        }
    })
})

it.each([
    ['', ''],
    ['append-to-body', '99'],
])('fits when it starts to show always, %s', async (attributes, zIndex) => {
    await page.viewport(320, 600)
    const state = mount(
        `<div style="position: absolute; top: 200px; left: 80px">
            <b-tooltip ${label} ${attributes} :always="always"><button>A button</button></b-tooltip>
        </div>`,
        { always: false },
    )
    await nextTick()
    state.always = true
    await nextTick()
    await nextTick()
    expect(side()).toBe('top')
    expect(problems()).toEqual([])
    expect(content().closest<HTMLElement>('body > *')!.style.zIndex).toBe(zIndex)
})
