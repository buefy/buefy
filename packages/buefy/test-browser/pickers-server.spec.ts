import { createApp } from 'vue'
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { commands } from 'vitest/browser'

import { createTestApp } from './app'

// Servers and browsers disagree on the day, the language and the device (#4651). Vue only corrects
// texts and input values when it takes over the HTML. Other attributes and classes stay wrong.

/** The browser is in UTC. */
const now = Date.UTC(2026, 0, 15, 10, 30)
const sameServer = { timeZone: 'UTC', now, locale: 'en-US' }

const places = {
    'where it is tomorrow': { ...sameServer, timeZone: 'Pacific/Kiritimati' },
    'where it is yesterday': { ...sameServer, timeZone: 'Pacific/Pago_Pago' },
    'that rendered it weeks ago': { ...sameServer, now: Date.UTC(2026, 0, 2) },
}

const phone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148'

const describeHtml = (host: Element) =>
    Array.from(host.querySelectorAll('*'), (el) => {
        const text = Array.from(el.childNodes, (node) => (node instanceof Text ? node.data : ''))
        return [
            el.tagName,
            [...el.classList].sort().join('.'),
            el.getAttribute('tabindex'),
            el.getAttribute('type'),
            el.hasAttribute('disabled'),
            // the server writes it with other spaces
            (el as HTMLElement).style.transform,
            text.join('').trim(),
        ].join(' ')
    })

/** Shows the HTML of a server, lets Vue take it over, and compares it with a new component. */
const takeOver = async (template: string, server = sameServer, browserTime = now) => {
    vi.useFakeTimers({ toFake: ['Date'], now: browserTime })
    const host = document.createElement('div')
    host.innerHTML = await commands.renderOnServerIn(template, server)
    document.body.append(host)
    const mounted = document.createElement('div')

    const problems: string[] = []
    const log = (message: unknown) => {
        // the template compiler logs something else
        if (/^\[Vue warn\]|Hydration/.test(String(message))) problems.push(String(message))
    }
    const spies = [
        vi.spyOn(console, 'error').mockImplementation(log),
        vi.spyOn(console, 'warn').mockImplementation(log),
    ]
    const app = createTestApp(template)
    const newApp = createTestApp(template, createApp)
    onTestFinished(() => {
        spies.forEach((spy) => spy.mockRestore())
        app.unmount()
        newApp.unmount()
        host.remove()
        vi.useRealTimers()
    })
    app.mount(host)
    newApp.mount(mounted)
    await new Promise((resolve) => setTimeout(resolve))
    return { host, problems, html: describeHtml(host), expected: describeHtml(mounted) }
}

const pickers = ['datepicker', 'datetimepicker', 'timepicker', 'clockpicker']

describe.each(Object.entries(places))('from a server %s', (_, server) => {
    it.each([
        '<b-datepicker inline />',
        '<b-datepicker />',
        '<b-datepicker inline :model-value="date" />',
        '<b-datepicker inline type="month" />',
        '<b-datepicker inline range :model-value="[date, date]" />',
        '<b-datepicker inline multiple :model-value="[date]" />',
        '<b-datepicker inline show-week-number />',
        '<b-datepicker inline nearby-month-days />',
        '<b-datepicker inline :min-date="date" />',
        '<b-datetimepicker inline />',
        '<b-datetimepicker inline :model-value="date" />',
        '<b-timepicker inline enable-seconds />',
        '<b-timepicker inline :model-value="date" />',
        '<b-clockpicker inline :model-value="date" />',
    ])('%s is right', async (template) => {
        const { problems, html, expected } = await takeOver(template, server)
        expect(problems).toEqual([])
        expect(html).toEqual(expected)
    })
})

it('marks today, and only that', async () => {
    const { host } = await takeOver('<b-datepicker inline />', places['where it is tomorrow'])
    const text = (selector: string) =>
        Array.from(host.querySelectorAll(selector), (el) => el.textContent!.trim())
    expect(text('.is-today')).toEqual(['15'])
    expect(text('a.datepicker-cell:not([tabindex="-1"])')).toEqual(['15'])
})

it('shows the new month if midnight passes on the way', async () => {
    const midnight = Date.UTC(2026, 1, 1)
    const server = { ...sameServer, now: midnight - 1000 }
    const template = '<b-datepicker inline />'
    const { host, html, expected } = await takeOver(template, server, midnight + 1000)
    expect(html).toEqual(expected)
    const selects = Array.from(host.querySelectorAll('select'), (el) => el.selectedOptions[0].text)
    expect(selects).toEqual(['February', '2026'])
    expect(host.querySelector('.is-today')!.textContent!.trim()).toBe('1')
})

describe('on a phone', () => {
    const cases = pickers.flatMap((name) => [
        `<b-${name} />`,
        `<b-${name} :model-value="date" class="mine" icon="calendar" />`,
        `<b-${name} inline :model-value="date" />`,
        `<b-${name} :mobile-native="false" />`,
        `<b-field label="Label" label-for="a"><b-${name} id="a" /></b-field>`,
    ])

    it.each(cases)('%s is right', async (template) => {
        vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(phone)
        onTestFinished(() => {
            vi.restoreAllMocks()
        })
        const { host, problems, html, expected } = await takeOver(template)
        expect(problems).toEqual([])
        expect(html).toEqual(expected)
        const isNative = !/inline|mobile-native/.test(template)
        expect(!!host.querySelector('input:not([type="text"])')).toBe(isNative)
    })
})

describe('from a server in another language', () => {
    const german = { ...sameServer, locale: 'de-DE' }

    it.each([
        '<b-datepicker inline :model-value="date" />',
        '<b-datetimepicker inline :model-value="date" />',
        '<b-timepicker inline :model-value="date" />',
    ])('%s changes to the language of the browser', async (template) => {
        const { html, expected } = await takeOver(template, german)
        expect(html).toEqual(expected)
    })

    it.each(pickers)('b-%s with locale is right at once', async (name) => {
        const template = `<b-${name} inline locale="fr-FR" :model-value="date" />`
        const { problems, html, expected } = await takeOver(template, german)
        expect(problems).toEqual([])
        expect(html).toEqual(expected)
    })
})

// Known to stay wrong, because the first render can't match. Move a case up with its fix.
describe('known differences', () => {
    const paris = { ...sameServer, timeZone: 'Europe/Paris' }

    it.fails.each([
        // the numbers of a 24 hour clock have other positions
        ['<b-clockpicker inline :model-value="date" />', { ...sameServer, locale: 'de-DE' }],
        // the same moment is another day or hour
        [`<b-datepicker inline :model-value="new Date('2026-01-10T23:30Z')" />`, paris],
        [`<b-datepicker inline :events="[new Date('2026-01-10T23:30Z')]" />`, paris],
        [`<b-clockpicker inline :min-time="new Date('2026-01-10T23:30Z')" />`, paris],
        [`<b-clockpicker inline :model-value="new Date('2026-01-10T12:30Z')" />`, paris],
        // other days belong to the month
        [
            '<b-datepicker inline nearby-month-days nearby-selectable-month-days />',
            { ...sameServer, now: Date.UTC(2025, 11, 31) },
        ],
    ])('%s is right', async (template, server) => {
        const { html, expected } = await takeOver(template, server)
        expect(html).toEqual(expected)
    })
})
