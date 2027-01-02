import { createApp } from 'vue'
import { expect, it, onTestFinished, vi } from 'vitest'
import { commands } from 'vitest/browser'

import { adapterCases } from './adapter-cases'
import { createTestApp } from './app'
import { templates } from './templates'
import { anyPart } from '../test-adapters/parts'

const cases: Record<string, string> = {
    ...templates,
    'BField with a message for several controls': `<b-field label="Name" message="Required" type="is-danger" horizontal><b-input /><b-select /></b-field>`,
    'BField with a message slot for a group': `<b-field label="Size" type="is-danger"><b-radio native-value="a">A</b-radio><b-radio native-value="b">B</b-radio><template #message>Required</template></b-field>`,
    'BTable with columns and default-sort': `<b-table :data="rows" :columns="[{ field: 'name', label: 'Name', sortable: true }]" :default-sort="['name', 'desc']" />`,
    'BTableColumn with default-sort': `<b-table :data="rows" :default-sort="['name', 'desc']"><b-table-column field="name" label="Name" sortable v-slot="{ row }">{{ row.name }}</b-table-column></b-table>`,
    'BDatetimepicker with a value and options for the time': `<b-datetimepicker :model-value="date" :timepicker="{ enableSeconds: true, hourFormat: '24' }" />`,
    'BTable with sort-multiple and default-sort': `<b-table :data="rows" :columns="[{ field: 'name', label: 'Name', sortable: true }]" sort-multiple :default-sort="['name', 'desc']" />`,
}

// closed, where `render-on-open` leaves the content out on both sides
const closed: Record<string, string> = {
    dropdown: `<b-dropdown $ aria-role="menu"><template #trigger><button>Open</button></template><b-dropdown-item value="a">A</b-dropdown-item></b-dropdown>`,
    'dropdown with links': `<b-dropdown $><b-dropdown-item has-link><a href="#a">A</a></b-dropdown-item></b-dropdown>`,
    datepicker: `<b-datepicker $ :model-value="date" />`,
    timepicker: `<b-timepicker $ :model-value="date" />`,
    clockpicker: `<b-clockpicker $ :model-value="date" />`,
    colorpicker: `<b-colorpicker $ model-value="#ff0000" />`,
    datetimepicker: `<b-datetimepicker $ :model-value="date" :timepicker="{ enableSeconds: true }" />`,
    autocomplete: `<b-autocomplete $ aria-label="Letter" :data="['a', 'b']" open-on-focus />`,
    taginput: `<b-taginput $ aria-label="Letters" :model-value="['a']" autocomplete :data="['c']" />`,
}
for (const [name, template] of Object.entries(closed)) {
    cases[`a closed ${name}`] = template.replace(/\$/g, '')
    cases[`a closed ${name} with render-on-open`] = template.replace(/\$/g, 'render-on-open')
}

// open from the start, where the server renders the content also with `render-on-open`
const open: Record<string, string> = {
    dropdown: `<open-dropdown $ aria-role="menu"><template #trigger><button>Open</button></template><b-dropdown-item value="a">A</b-dropdown-item></open-dropdown>`,
    autocomplete: `<open-autocomplete $ aria-label="Letter" :data="['a', 'b']" />`,
}
for (const [name, template] of Object.entries(open)) {
    cases[`an open ${name}`] = template.replace(/\$/g, '')
    cases[`an open ${name} with render-on-open`] = template.replace(/\$/g, 'render-on-open')
}

// where the attributes go is decided before the first render, also on a server (#4659)
for (const name of [
    'checkbox',
    'checkbox-button',
    'radio',
    'radio-button',
    'switch',
    'input',
    'otpinput',
]) {
    for (const idOnInput of [false, true]) {
        cases[`b-${name} with an id and id-on-input ${idOnInput}`] =
            `<b-${name} id="a" class="mine" style="color: red" data-test="1" :id-on-input="${idOnInput}" />`
    }
    cases[`b-${name} with an aria-label`] = `<b-${name} class="mine" aria-label="Name" />`
}

// Vue doesn't compare these
const accessibility = (host: Element) =>
    Array.from(host.querySelectorAll('*'), (el) => [
        el.tagName,
        ...Array.from(el.attributes, ({ name, value }) => `${name}="${value}"`)
            .filter((attribute) => /^(aria-|data-|role=)/.test(attribute))
            .sort(),
    ])

/** Lets the browser take over what a server rendered, and returns what Vue complained about. */
const takesOver = async (template: string, withIcons = false, withAdapter = false) => {
    const host = document.createElement('div')
    host.innerHTML = await commands.renderOnServer(template, withIcons, withAdapter)
    document.body.append(host)

    const problems: string[] = []
    const app = createTestApp(template, undefined, undefined, withIcons, withAdapter)
    app.config.warnHandler = (message) => {
        problems.push(message)
    }
    // Vue logs mismatches here too
    const log = vi.spyOn(console, 'error').mockImplementation((message) => {
        problems.push(String(message))
    })
    onTestFinished(() => {
        log.mockRestore()
        app.unmount()
        host.remove()
    })
    app.mount(host)
    await new Promise((resolve) => setTimeout(resolve))
    return { host, problems }
}

it.each(Object.keys(cases))('%s takes over the HTML of the server', async (name) => {
    expect((await takesOver(cases[name])).problems).toEqual([])
})

// The adapters of the `icons` option run on the server and in the browser, and have to agree.
it.each(Object.keys(cases))('%s takes over the icons of adapters', async (name) => {
    const { host, problems } = await takesOver(cases[name], true)
    expect(problems).toEqual([])
    // every icon in these templates is one that the adapters of the test have
    expect(host.querySelectorAll(`.icon:not(.has-adapter-icon)`)).toHaveLength(0)
})

// The `cssAdapter` option gets the state on both sides, and Vue compares the classes.
it.each(Object.keys(cases))('%s takes over the classes of an adapter', async (name) => {
    expect((await takesOver(cases[name], false, true)).problems).toEqual([])
})

// not one test for each, because there are so many, so it needs more time than others
it('components with an adapter take over the HTML of the server in every state', async () => {
    const problems: Record<string, string[]> = {}
    let count = 0
    // one that is open covers the page, and there are only a few. A server renders no dialog
    const templates = adapterCases.filter((template) => !/<b-(modal|dialog)/.test(template))
    for (const template of templates) {
        const html = await commands.renderOnServer(template, false, true)
        expect(html).toContain('x-')
        const host = document.createElement('div')
        host.innerHTML = html
        document.body.append(host)
        const app = createTestApp(template, undefined, undefined, false, true)
        const found: string[] = []
        app.config.warnHandler = (message) => found.push(message)
        const log = vi.spyOn(console, 'error').mockImplementation((text) => found.push(`${text}`))
        app.mount(host)
        log.mockRestore()
        app.unmount()
        host.remove()
        if (found.length) problems[template] = found
        count++
    }
    expect(problems).toEqual({})
    expect(count).toBeGreaterThan(1000)
    // thousands of templates, which take long on a busy computer
}, 300_000)

/**
 * A server knows all items before it renders their buttons, but in the browser the buttons
 * only appear after `mounted()`. tabs-hydration.spec.ts compares these.
 */
const buttonsAfterMount = ['BStepItem', 'BSteps', 'BTabItem', 'BTabs']
/**
 * The checkboxes of its rows point to what names them by ids, which a server doesn't have.
 * table-checkbox-names.spec.ts checks them.
 */
const namedAfterMount = ['BTable']
const sameAtOnce = Object.keys(cases).filter(
    (name) => ![...buttonsAfterMount, ...namedAfterMount].includes(name),
)

it.each(sameAtOnce)('%s has the same ARIA attributes on a server', async (name) => {
    const server = document.createElement('div')
    server.innerHTML = await commands.renderOnServer(cases[name])
    const browser = document.createElement('div')
    const app = createTestApp(cases[name], createApp)
    onTestFinished(() => app.unmount())
    app.mount(browser)
    // before Vue updates what changed in mounted()
    expect(accessibility(server)).toEqual(accessibility(browser))
})

it.each(['', 'render-on-open'])(
    'a menu that is open on the server keeps its content when it closes (%s)',
    async (attribute) => {
        const template = Object.values(open).join('').replace(/\$/g, attribute)
        const host = document.createElement('div')
        host.innerHTML = await commands.renderOnServer(template)
        document.body.append(host)
        const count = () =>
            host.querySelectorAll(anyPart('dropdown.item', 'autocomplete.option')).length
        expect(count()).toBe(3)
        const app = createTestApp(template)
        onTestFinished(() => {
            app.unmount()
            host.remove()
        })
        app.mount(host)
        expect(count()).toBe(3)
        // closes both
        document.body.click()
        await vi.waitFor(() => {
            const menus = Array.from(
                host.querySelectorAll(anyPart('dropdown.menu', 'autocomplete.menu')),
            )
            expect(menus.map((menu) => getComputedStyle(menu).display)).toEqual(['none', 'none'])
        })
        expect(count()).toBe(3)
    },
)
