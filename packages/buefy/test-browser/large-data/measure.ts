import { createApp, nextTick, type Component, type ComponentPublicInstance } from 'vue'

import Buefy from '../../src'
import '../../src/scss/versions/buefy-bulma-bundle.scss'
import { rendered } from './data'
import TablePage from './TablePage.vue'
import TreePage from './TreePage.vue'

export interface Step {
    name: string
    /** Milliseconds until the page has its new layout. */
    time: number
    /** Different rows, or nodes, that rendered. Only when counting. */
    count: number
}

const open = (page: Component, props: Record<string, unknown>, isCounting: boolean) => {
    const host = document.createElement('div')
    document.body.append(host)
    const app = createApp(page, props)
    app.use(Buefy)
    if (isCounting) {
        const count = function (this: ComponentPublicInstance) {
            if (this.$options.name === 'BTreeNode') rendered.nodes++
        }
        app.mixin({ mounted: count, updated: count })
    }
    const steps: Step[] = []
    let vm: ComponentPublicInstance
    const step = async (name: string, action: () => void) => {
        // the page is idle before each step
        await new Promise((resolve) => setTimeout(resolve, 20))
        rendered.rows.clear()
        rendered.nodes = 0
        const start = performance.now()
        action()
        await nextTick()
        // makes the browser compute the layout
        void document.body.offsetHeight
        const time = performance.now() - start
        steps.push({ name, time, count: rendered.rows.size + rendered.nodes })
    }
    return {
        step,
        steps,
        host,
        mount: () => (vm = app.mount(host)),
        expandAll: () => (vm as InstanceType<typeof TreePage>).expandAll(),
        moveFirstRow: () => (vm as InstanceType<typeof TablePage>).moveFirstRow(),
        click: (selector: string) => host.querySelector<HTMLElement>(selector)!.click(),
        close() {
            app.unmount()
            host.remove()
        },
    }
}

const measureTable = async (kind: string, size: number, isCounting: boolean) => {
    const page = open(TablePage, { kind, size }, isCounting)
    const { step, click, host } = page
    await step('first render', page.mount)
    await step('select one row', () => click('tbody tr:nth-child(3)'))
    await step('check one row', () => click('tbody tr:nth-child(5) .checkbox'))
    // also shows styles that depend on the place of an element, which a browser checks again
    await step('move the first row to the end', page.moveFirstRow)
    await step('sort', () => click('th.is-sortable'))
    await step('filter', () => {
        const input = host.querySelector<HTMLInputElement>('th input.input')!
        input.value = 'lima'
        input.dispatchEvent(new Event('input'))
    })
    const input = host.querySelector<HTMLInputElement>('th input.input')!
    input.value = ''
    input.dispatchEvent(new Event('input'))
    await nextTick()
    await step('check all rows', () => click('thead .checkbox input'))
    page.close()
    return page.steps
}

const measureTree = async (size: number, isCounting: boolean) => {
    const checkboxes = open(TreePage, { size, mode: 'checkbox', open: true }, isCounting)
    await checkboxes.step('open, all expanded', checkboxes.mount)
    await checkboxes.step('check a parent', () => checkboxes.click('.b-tree-node .checkbox'))
    checkboxes.close()

    const single = open(TreePage, { size, mode: 'single' }, isCounting)
    await single.step('open, all collapsed', single.mount)
    await single.step('expand all', single.expandAll)
    await single.step('select one node', () => single.click('.b-tree-node .b-tree-node'))
    single.close()
    return [...checkboxes.steps, ...single.steps]
}

declare global {
    interface Window {
        measure(kind: string, size: number, isCounting: boolean): Promise<Step[]>
    }
}

window.measure = (kind, size, isCounting) =>
    kind === 'tree' ? measureTree(size, isCounting) : measureTable(kind, size, isCounting)
