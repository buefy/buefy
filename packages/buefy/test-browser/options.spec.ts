import { createApp } from 'vue'
import { expect, it, onTestFinished } from 'vitest'
import { page, userEvent } from 'vitest/browser'

import Buefy, { ToastProgrammatic, type BuefyConfigOptions } from '../src'
import '../src/scss/versions/buefy-bulma-bundle.scss'
import { part } from '../test-adapters/parts'

const show = (id: string, options?: BuefyConfigOptions) => {
    const host = document.createElement('div')
    host.dataset.testid = id
    document.body.append(host)
    const app = createApp({
        template: `
            <b-datepicker :mobile-native="false" editable :model-value="new Date(2026, 0, 15)" />
            <button @click="$buefy.dialog.alert({ message: '${id}', animation: '' })">Open</button>`,
    })
    app.use(Buefy, options)
    app.mount(host)
    onTestFinished(() => {
        app.unmount()
        host.remove()
    })
    return page.getByTestId(id)
}

it('uses the options of each app on the same page', async () => {
    const formatted = (text: string) => ({
        defaultDateFormatter: () => text,
        defaultDialogConfirmText: `${text} OK`,
    })
    const apps = {
        first: show('first', formatted('First')),
        second: show('second', formatted('Second')),
        plain: show('plain', { defaultLocale: 'en-US' }),
    }
    await expect.element(apps.first.getByRole('textbox').first()).toHaveValue('First')
    await expect.element(apps.second.getByRole('textbox').first()).toHaveValue('Second')
    await expect.element(apps.plain.getByRole('textbox').first()).toHaveValue('1/15/2026')

    for (const [id, label] of [
        ['first', 'First OK'],
        ['second', 'Second OK'],
        ['plain', 'OK'],
    ] as const) {
        await userEvent.click(apps[id].getByRole('button', { name: 'Open' }))
        const confirm = page.getByRole('button', { name: label, exact: true })
        await userEvent.click(confirm)
        await expect.element(confirm).not.toBeInTheDocument()
    }
})

it('shows a toast where each app wants it, and one without an app where the page does', async () => {
    const open = (options?: BuefyConfigOptions) => {
        const app = createApp({}).use(Buefy, options)
        app.config.globalProperties.$buefy.toast.open({ message: 'From an app', queue: false })
    }
    const top = (toast: Element) => toast.getBoundingClientRect().top < window.innerHeight / 2
    open({ defaultToastPosition: 'is-bottom', defaultToastDuration: 500 })
    open({ defaultToastDuration: 500 })
    const toasts = page.getByText('From an app')
    await expect.poll(() => toasts.elements().length).toBe(2)
    expect(toasts.elements().map(top).sort()).toEqual([false, true])

    new ToastProgrammatic().open({ message: 'Without an app', queue: false })
    const toast = page.getByText('Without an app')
    await expect.element(toast).toBeVisible()
    expect(top(toast.element())).toBe(false)
    await expect
        .poll(() => document.querySelectorAll(part('toast')).length, { timeout: 5000 })
        .toBe(0)
})
