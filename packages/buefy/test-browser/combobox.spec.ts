import axe from 'axe-core'
import { cdp, page, server, userEvent } from 'vitest/browser'
import { describe, expect, it } from 'vitest'

import { mount } from './mount'
import './no-animations.css'
import { part } from '../test-adapters/parts'

/*
 * What a screen reader gets of the suggestions (#4648): the accessibility tree of Chrome, and axe
 * for the open list.
 */

interface AXNode {
    nodeId: string
    ignored: boolean
    role?: { value: string }
    name?: { value: string }
    properties?: {
        name: string
        value: { value?: unknown; relatedNodes?: { backendDOMNodeId: number }[] }
    }[]
    childIds?: string[]
    backendDOMNodeId?: number
}
interface Frame {
    frame: { id: string; name?: string; url: string }
    childFrames?: Frame[]
}
interface Session {
    send(method: 'Page.getFrameTree'): Promise<{ frameTree: Frame }>
    send(
        method: 'Accessibility.getFullAXTree',
        params: { frameId: string },
    ): Promise<{ nodes: AXNode[] }>
}

/** The combobox and its list as Chrome tells them to a screen reader. */
const readTree = async () => {
    const session = cdp() as unknown as Session
    // the tests run in a frame
    const { frameTree } = await session.send('Page.getFrameTree')
    const { frame } = frameTree.childFrames![0]
    const { nodes } = await session.send('Accessibility.getFullAXTree', { frameId: frame.id })
    const find = (role: string) =>
        nodes.filter((node) => !node.ignored && node.role?.value === role)
    const nameOf = (node?: AXNode) => node?.name?.value
    const property = (node: AXNode, name: string) =>
        node.properties?.find((item) => item.name === name)?.value

    const [combobox] = find('combobox')
    const related = (name: string) => {
        const id = property(combobox, name)?.relatedNodes?.[0]?.backendDOMNodeId
        return id === undefined
            ? undefined
            : nodes.find(({ backendDOMNodeId }) => backendDOMNodeId === id)
    }
    return {
        name: nameOf(combobox),
        expanded: property(combobox, 'expanded')?.value,
        focused: property(combobox, 'focused')?.value,
        list: nameOf(related('controls')),
        active: nameOf(related('activedescendant')),
        options: find('option').map(nameOf),
        groups: find('group').map(nameOf),
        selected: find('option')
            .filter((node) => property(node, 'selected')?.value === true)
            .map(nameOf),
    }
}

const findProblems = async () => {
    const { violations } = await axe.run(document.body, {
        runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'],
        rules: {
            // of the page, not of the component
            region: { enabled: false },
            'page-has-heading-one': { enabled: false },
            // the "empty" slot is grey, like all disabled items
            'color-contrast': { enabled: false },
        },
    })
    return violations.flatMap(({ id, nodes }) => nodes.map(({ html }) => `${id}: ${html}`))
}

const autocomplete = `<b-autocomplete v-model="text" aria-label="Letter" open-on-focus
    :data="['ab', 'abc'].filter((item) => item.includes(text))" :append-to-body="inBody" />`

describe.runIf(server.browser === 'chromium').each([false, true])(
    'accessibility tree, append-to-body %s',
    (inBody) => {
        it('follows typing, arrow keys, choosing and Escape', async () => {
            const state = mount(`<main>${autocomplete}</main>`, { text: '', inBody })
            const closed = {
                name: 'Letter',
                expanded: false,
                focused: true,
                list: undefined,
                active: undefined,
                options: [],
                groups: [],
                selected: [],
            }
            const open = { ...closed, expanded: true, list: 'Letter', options: ['ab', 'abc'] }
            expect(await readTree()).toMatchObject({ expanded: false, options: [] })

            await userEvent.tab()
            expect(await readTree()).toEqual(open)
            await userEvent.keyboard('{ArrowDown}{ArrowDown}')
            expect(await readTree()).toEqual({ ...open, active: 'abc', selected: ['abc'] })
            await userEvent.keyboard('{ArrowUp}')
            expect(await readTree()).toEqual({ ...open, active: 'ab', selected: ['ab'] })

            // the highlighted item isn't in the list anymore
            await userEvent.keyboard('abc')
            expect(await readTree()).toEqual({ ...open, options: ['abc'] })
            await userEvent.keyboard('{ArrowDown}{Enter}')
            expect(await readTree()).toEqual(closed)
            expect(state.text).toBe('abc')

            await userEvent.keyboard('{Backspace}')
            expect(await readTree()).toEqual(open)
            await userEvent.keyboard('{Escape}')
            expect(await readTree()).toEqual(closed)
        })
    },
)

it.runIf(server.browser === 'chromium')('names groups in the accessibility tree', async () => {
    mount(`<main><b-autocomplete aria-label="Name" open-on-focus group-field="type"
        group-options="items" :data="[{ type: 'A', items: ['a'] }, { type: 'B', items: ['b'] }]"
    /></main>`)
    await userEvent.tab()
    await userEvent.keyboard('{ArrowDown}{ArrowDown}')
    expect(await readTree()).toMatchObject({ groups: ['A', 'B'], active: 'b' })
})

it.runIf(server.browser === 'chromium')('reads suggestions of a taginput', async () => {
    mount(`<main><b-taginput aria-label="Tags" autocomplete open-on-focus :data="['a', 'b']"
        /></main>`)
    await userEvent.tab()
    await userEvent.keyboard('{ArrowDown}')
    expect(await readTree()).toMatchObject({ name: 'Tags', list: 'Tags', active: 'a' })
})

const slots = `<template #header>Header</template><template #footer>Footer</template>
    <template #empty>None</template>`

it.each([
    ['an item', `aria-label="Name" :data="['a', 'b']">`],
    ['append-to-body', `aria-label="Name" :data="['a', 'b']" append-to-body>`],
    [
        'groups',
        `aria-label="Name" group-field="type" group-options="items"
            :data="[{ type: 'A', items: ['a'] }]">`,
    ],
    ['header and footer', `aria-label="Name" :data="['a']">${slots}`],
    [
        'selectable header and footer',
        `aria-label="Name" :data="['a']" selectable-header selectable-footer>${slots}`,
    ],
    ['the empty slot', `aria-label="Name" :data="[]">${slots}`],
    [
        'the empty slot and a selectable footer',
        `aria-label="Name" :data="[]" selectable-footer>${slots}`,
    ],
    ['a placeholder', `placeholder="Name" :data="['a']">`],
])('has no accessibility problems with %s in the open list', async (_name, content) => {
    mount(`<main><b-autocomplete open-on-focus ${content}</b-autocomplete></main>`)
    await page.getByRole('combobox').click()
    await userEvent.keyboard('{ArrowDown}')
    await expect
        .poll(() => document.querySelector(part('autocomplete.content'))!.clientHeight)
        .not.toBe(0)
    expect(await findProblems()).toEqual([])
})

it.each(['text', 'search', 'email', 'tel', 'url', 'password', 'number', 'textarea'])(
    'has a role that is allowed with type %s',
    async (type) => {
        mount(`<main><b-autocomplete aria-label="Name" type="${type}" :data="['a']" /></main>`)
        const { violations } = await axe.run(document.body, { runOnly: ['aria-allowed-role'] })
        expect(violations).toEqual([])
    },
)

it.each(['', 'append-to-body'])(
    'has no accessibility problems in a taginput %s',
    async (append) => {
        mount(`<main><b-taginput aria-label="Name" autocomplete open-on-focus :data="['a', 'b']"
        ${append} /></main>`)
        await page.getByRole('combobox').click()
        await userEvent.keyboard('{ArrowDown}')
        expect(await findProblems()).toEqual([])
    },
)
