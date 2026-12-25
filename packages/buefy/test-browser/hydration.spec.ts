import { expect, it, onTestFinished, vi } from 'vitest'
import { commands } from 'vitest/browser'

import { createTestApp } from './app'
import { templates } from './templates'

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
