import { createApp } from 'vue'
import { expect, it, onTestFinished, vi } from 'vitest'
import { commands } from 'vitest/browser'

import { createTestApp } from './app'
import { templates } from './templates'

// Vue doesn't compare these
const accessibility = (host: Element) =>
    Array.from(host.querySelectorAll('*'), (el) => [
        el.tagName,
        ...Array.from(el.attributes, ({ name, value }) => `${name}="${value}"`)
            .filter((attribute) => /^(aria-|data-|role=)/.test(attribute))
            .sort(),
    ])

it.each(Object.keys(templates))('%s takes over the HTML of the server', async (name) => {
    const host = document.createElement('div')
    host.innerHTML = await commands.renderOnServer(templates[name])
    document.body.append(host)

    const problems: string[] = []
    const app = createTestApp(templates[name])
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
    expect(problems).toEqual([])
})

it.each(Object.keys(templates))('%s has the same ARIA attributes on a server', async (name) => {
    const server = document.createElement('div')
    server.innerHTML = await commands.renderOnServer(templates[name])
    const browser = document.createElement('div')
    const app = createTestApp(templates[name], createApp)
    onTestFinished(() => app.unmount())
    app.mount(browser)
    // before Vue updates what changed in mounted()
    expect(accessibility(server)).toEqual(accessibility(browser))
})
