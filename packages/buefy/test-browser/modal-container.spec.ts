import { page, userEvent } from 'vitest/browser'
import { describe, expect, it, onTestFinished } from 'vitest'
import { markRaw, nextTick, type ComponentCustomProperties } from 'vue'

import { mount } from './mount'
import './no-animations.css'
import { part } from '../test-adapters/parts'

type Buefy = ComponentCustomProperties['$buefy']
type Params = Exclude<Parameters<Buefy['modal']['open']>[0], string>

const find = (selector: string) => document.querySelector<HTMLElement>(selector)
const rect = (selector: string) => {
    const { left, top, right, bottom } = find(selector)!.getBoundingClientRect()
    return { left, top, right, bottom }
}
const isClipped = () => getComputedStyle(document.documentElement).overflowY === 'hidden'
const removed = () => expect.poll(() => find(part('modal'))).toBeNull()
const tall = '<div class="box" style="height: 2000px">Text</div>'

/** Mounts a page with a sidebar, and returns a function that opens a modal next to it. */
const mountLayout = (size = 'height: 600px', content = '<button>Page</button>') => {
    let buefy!: Buefy
    const opened: { close: () => void }[] = []
    mount(
        `{{ use($buefy) }}
        <div style="display: flex">
            <div style="width: 300px"><button>Sidebar</button></div>
            <div id="main" style="flex: 1; position: relative; ${size}">${content}</div>
        </div>`,
        {
            use: (value: Buefy) => {
                buefy = value
            },
        },
    )
    onTestFinished(() => opened.forEach((modal) => modal.close()))
    return async (params: Params = {}) => {
        const modal = buefy.modal.open({ container: '#main', content: 'Text', ...params })
        opened.push(modal)
        await nextTick()
        // also the transition, which scales the content
        await expect.poll(() => find(part('modal'))?.checkVisibility()).toBe(true)
        await expect.poll(() => find('[class*="-enter-active"]')).toBeNull()
        return modal
    }
}

describe('a modal in a container', () => {
    it('covers only the container', async () => {
        const open = mountLayout()
        await open()
        expect(rect(part('modal'))).toEqual(rect('#main'))
        expect(rect(part('modal.background'))).toEqual(rect('#main'))
        const main = rect('#main')
        const x = rect(part('modal.close'))
        expect(main.right - x.right).toBe(20)
        expect(x.top - main.top).toBe(20)
        // the page is still locked, as with a dialog in a container
        expect(isClipped()).toBe(true)
        await page.getByRole('button', { name: 'Sidebar' }).click()
        expect(find(part('modal'))).not.toBeNull()
    })

    it.each([
        ['Escape', () => userEvent.keyboard('{Escape}')],
        ['X', () => page.getByRole('button', { name: 'close' }).click()],
        [
            'a click on its background',
            () => userEvent.click(find(part('modal.background'))!, { position: { x: 5, y: 5 } }),
        ],
    ])('closes with %s', async (_name, close) => {
        const open = mountLayout()
        await open()
        await close()
        await removed()
        expect(isClipped()).toBe(false)
        expect(find('#main')!.querySelector(part('modal'))).toBeNull()
    })

    it('covers it with `scroll` set to `keep` too', async () => {
        const open = mountLayout()
        await open({ scroll: 'keep' })
        expect(rect(part('modal'))).toEqual(rect('#main'))
    })

    it('keeps the focus inside', async () => {
        const open = mountLayout()
        await open({ content: '<button>First</button><button>Last</button>', canCancel: false })
        for (const name of ['First', 'Last', 'First']) {
            await userEvent.tab()
            await expect.element(page.getByRole('button', { name })).toHaveFocus()
        }
    })

    it('scrolls content that is higher than a small container', async () => {
        const open = mountLayout('height: 200px')
        await open({ content: tall })
        const main = rect('#main')
        const content = rect('.animation-content')
        expect(content.top).toBeGreaterThanOrEqual(main.top)
        expect(content.bottom).toBeLessThanOrEqual(main.bottom)
        const element = find('.animation-content')!
        expect(element.scrollHeight).toBeGreaterThan(element.clientHeight)
    })

    const card = `<div class="modal-card">
        <header class="modal-card-head">Title</header>
        <section class="modal-card-body">${tall}</section>
        <footer class="modal-card-foot"><button>Save</button></footer>
    </div>`

    it.each([
        ['a card', card, false],
        ['a card in a form', `<form>${card}</form>`, false],
        ['a card that fills the container', card, true],
    ])('keeps the footer of %s in view', async (_name, content, fullScreen) => {
        const open = mountLayout('height: 350px')
        await open({ content, fullScreen, hasModalCard: true })
        const main = rect('#main')
        expect(rect('.modal-card-head').top).toBeGreaterThanOrEqual(main.top)
        expect(rect('.modal-card-foot').bottom).toBeLessThanOrEqual(main.bottom)
        // only the body scrolls
        const wrapper = find('.animation-content')!
        expect(wrapper.scrollHeight).toBe(wrapper.clientHeight)
        const body = find('.modal-card-body')!
        expect(body.scrollHeight).toBeGreaterThan(body.clientHeight)
    })

    it('keeps the height that an app gives its card', async () => {
        const style = document.createElement('style')
        style.textContent = '.my-card { max-height: 200px }'
        document.head.append(style)
        onTestFinished(() => style.remove())
        const open = mountLayout()
        await open({ content: card.replace('"modal-card"', '"modal-card my-card"') })
        expect(find('.modal-card')!.offsetHeight).toBe(200)
    })

    it('fills the container with a card and `full-screen`', async () => {
        const open = mountLayout('height: 350px')
        await open({
            component: markRaw({ template: card }),
            fullScreen: true,
            hasModalCard: true,
        })
        expect(rect('.modal-card')).toEqual(rect('#main'))
    })

    it('fills the container with `full-screen`', async () => {
        const open = mountLayout('height: 300px')
        await open({ fullScreen: true })
        const main = rect('#main')
        const { top, bottom } = rect('.animation-content')
        expect([top, bottom]).toEqual([main.top, main.bottom])
    })

    it('covers the visible page if nothing matches', async () => {
        const open = mountLayout('height: 3000px')
        window.scrollTo(0, 500)
        await open({ container: '#missing' })
        expect(rect(part('modal')).top).toBe(0)
        expect(rect(part('modal')).bottom).toBe(window.innerHeight)
    })

    it('puts the one opened last on top', async () => {
        const open = mountLayout()
        const first = await open({ customClass: 'is-first' })
        await open({ customClass: 'is-second' })
        const { left, top } = rect('#main')
        const onTop = () => document.elementFromPoint(left + 5, top + 5)!.closest(part('modal'))
        expect(onTop()).toBe(find('.is-second'))
        first.close()
        await expect.poll(() => find('.is-first')).toBeNull()
        expect(onTop()).toBe(find('.is-second'))
        expect(isClipped()).toBe(true)
    })
})

// The modal has its own app, which doesn't know that the page changed
describe('a container that leaves the page before its modal', () => {
    it.each([
        ['is removed', '<component :is="show ? page : \'p\'" />'],
        [
            'is hidden by keep-alive',
            '<keep-alive><component :is="show ? page : \'p\'" /></keep-alive>',
        ],
    ])('unlocks the page once the modal is closed, if it %s', async (_name, template) => {
        let buefy!: Buefy
        const state = mount(`{{ use($buefy) }}${template}`, {
            show: true,
            page: markRaw({ template: '<div id="main" style="position: relative">Main</div>' }),
            use: (value: Buefy) => {
                buefy = value
            },
        })
        const modal = buefy.modal.open({ container: '#main', content: 'Text' })
        onTestFinished(() => modal.close())
        await expect.poll(() => find(part('modal'))?.checkVisibility()).toBe(true)

        state.show = false
        await nextTick()
        expect(find(part('modal'))).toBeNull()
        expect(isClipped()).toBe(true)
        modal.close()
        await expect.poll(isClipped).toBe(false)

        state.show = true
        await nextTick()
        await expect.poll(() => find('#main')!.children.length).toBe(0)
    })
})
