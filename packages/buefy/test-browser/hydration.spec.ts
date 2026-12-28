import { createApp } from 'vue'
import { expect, it, onTestFinished, vi } from 'vitest'
import { commands } from 'vitest/browser'

import { createTestApp } from './app'
import { templates } from './templates'

const cases: Record<string, string> = {
    ...templates,
    'BField with a message for several controls': `<b-field label="Name" message="Required" type="is-danger" horizontal><b-input /><b-select /></b-field>`,
    'BField with a message slot for a group': `<b-field label="Size" type="is-danger"><b-radio native-value="a">A</b-radio><b-radio native-value="b">B</b-radio><template #message>Required</template></b-field>`,
    'BTable with columns and default-sort': `<b-table :data="rows" :columns="[{ field: 'name', label: 'Name', sortable: true }]" :default-sort="['name', 'desc']" />`,
    'BTableColumn with default-sort': `<b-table :data="rows" :default-sort="['name', 'desc']"><b-table-column field="name" label="Name" sortable v-slot="{ row }">{{ row.name }}</b-table-column></b-table>`,
    'BDatetimepicker with a value and options for the time': `<b-datetimepicker :model-value="date" :timepicker="{ enableSeconds: true, hourFormat: '24' }" />`,
    'BTable with sort-multiple and default-sort': `<b-table :data="rows" :columns="[{ field: 'name', label: 'Name', sortable: true }]" sort-multiple :default-sort="['name', 'desc']" />`,
}

// where the attributes go is decided before the first render, also on a server (#4659)
for (const name of ['checkbox', 'checkbox-button', 'radio', 'radio-button', 'switch', 'input']) {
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
const takesOver = async (name: string, withIcons = false) => {
    const host = document.createElement('div')
    host.innerHTML = await commands.renderOnServer(cases[name], withIcons)
    document.body.append(host)

    const problems: string[] = []
    const app = createTestApp(cases[name], undefined, undefined, withIcons)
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
    expect((await takesOver(name)).problems).toEqual([])
})

// The adapters of the `icons` option run on the server and in the browser, and have to agree.
it.each(Object.keys(cases))('%s takes over the icons of adapters', async (name) => {
    const { host, problems } = await takesOver(name, true)
    expect(problems).toEqual([])
    // every icon in these templates is one that the adapters of the test have
    expect(host.querySelectorAll('.icon:not(.has-adapter-icon)')).toHaveLength(0)
})

/**
 * A server knows all items before it renders their buttons, but in the browser the buttons
 * only appear after `mounted()`. tabs-hydration.spec.ts compares these.
 */
const buttonsAfterMount = ['BStepItem', 'BSteps', 'BTabItem', 'BTabs']
/** Its rows are named by what they show, which table-checkbox-names.spec.ts checks. */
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
