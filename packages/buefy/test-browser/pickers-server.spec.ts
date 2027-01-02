import { createApp } from 'vue'
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { commands } from 'vitest/browser'

import { createTestApp } from './app'
import { part, stateClass } from '../test-adapters/parts'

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

/** Ids such as `b-control-4` have another number in each app. */
const withoutNumbers = (ids: string) => ids.replace(/\b((?:b|cp)-[a-z-]+)-\d+\b/g, '$1')

const describeHtml = (host: Element) =>
    Array.from(host.querySelectorAll('*'), (el) => {
        const text = Array.from(el.childNodes, (node) => (node instanceof Text ? node.data : ''))
        return [
            el.tagName,
            withoutNumbers(el.id),
            ...Array.from(el.attributes, ({ name, value }) => `${name}=${withoutNumbers(value)}`)
                .filter((attribute) => /^(for|aria-[a-z]+)=/.test(attribute))
                .sort(),
            [...el.classList].sort().join('.'),
            el.getAttribute('tabindex'),
            el.getAttribute('type'),
            el.hasAttribute('disabled'),
            // The server writes it with other spaces, and WebKit leaves out a zero at the end
            (el as HTMLElement).style.transform.replace(/, 0px\)/g, ')'),
            text.join('').trim(),
        ].join(' ')
    })

/** Shows the HTML of a server, lets Vue take it over, and compares it with a new component. */
const takeOver = async (template: string, server = sameServer, browserTime = now) => {
    vi.useFakeTimers({ toFake: ['Date'], now: browserTime })
    const host = document.createElement('div')
    host.innerHTML = await commands.renderOnServerIn(template, server)
    // otherwise a server that renders nothing would look like a difference
    expect(host.querySelector('div')).not.toBeNull()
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
    return { host, mounted, problems, html: describeHtml(host), expected: describeHtml(mounted) }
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
    expect(text(part('datepicker.day', 'today'))).toEqual(['15'])
    expect(text(`${part('datepicker.day')}[role="button"]:not([tabindex="-1"])`)).toEqual(['15'])
})

it('shows the new month if midnight passes on the way', async () => {
    const midnight = Date.UTC(2026, 1, 1)
    const server = { ...sameServer, now: midnight - 1000 }
    const template = '<b-datepicker inline />'
    const { host, html, expected } = await takeOver(template, server, midnight + 1000)
    expect(html).toEqual(expected)
    const selects = Array.from(host.querySelectorAll('select'), (el) => el.selectedOptions[0].text)
    expect(selects).toEqual(['February', '2026'])
    expect(host.querySelector(part('datepicker.day', 'today'))!.textContent!.trim()).toBe('1')
})

describe('on a phone', () => {
    const usePhone = () => {
        vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(phone)
        onTestFinished(() => {
            vi.restoreAllMocks()
        })
    }

    const cases = pickers.flatMap((name) => [
        `<b-${name} />`,
        `<b-${name} :model-value="date" class="mine" icon="calendar" />`,
        `<b-${name} append-to-body />`,
        `<b-${name} inline :model-value="date" />`,
        `<b-${name} :mobile-native="false" />`,
        `<b-field label="Label" label-for="a"><b-${name} id="a" /></b-field>`,
        `<b-${name} id="a" class="mine" id-on-input />`,
    ])
    const slot = '<template #trigger><button>Open</button></template>'

    it.each([
        ...cases,
        `<b-field label-for="a"><b-datepicker id="a">${slot}</b-datepicker></b-field>`,
        '<b-colorpicker mobile-native class="mine" />',
        '<b-colorpicker mobile-native inline representation="square" />',
        `<b-field label-for="a"><b-colorpicker mobile-native id="a">${slot}</b-colorpicker></b-field>`,
    ])('%s is right', async (template) => {
        usePhone()
        const bodyChildren = document.body.childElementCount
        const { host, problems, html, expected } = await takeOver(template)
        expect(problems).toEqual([])
        expect(html).toEqual(expected)
        expect(document.body.childElementCount).toBe(bodyChildren + 1)
        const isNative = !/inline|="false"/.test(template)
        const native = '[type=date], [type=time], [type=datetime-local], [type=color]'
        expect(!!host.querySelector(native)).toBe(isNative)
    })

    // their input is replaced after the parent is mounted
    it.each([...pickers, 'colorpicker mobile-native'])(
        'b-%s can get the focus as soon as the parent is mounted',
        async (name) => {
            usePhone()
            const template = `<b-${name} @vue:mounted="({ component }) => component.proxy.focus()" />`
            const { host } = await takeOver(template)
            expect(document.activeElement).toBe(host.querySelector('input'))
        },
    )
})

it.each([
    '<b-timepicker inline enable-seconds />',
    '<b-timepicker inline locale="es-CO" />',
    '<b-timepicker locale="es-CO" :model-value="date" />',
    '<b-clockpicker inline locale="es-CO" />',
])('%s is right from a server with other spaces before AM', async (template) => {
    const server = { ...sameServer, hasNarrowSpaces: true }
    const { problems, html, expected } = await takeOver(template, server)
    expect(problems).toEqual([])
    expect(html).toEqual(expected)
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

// Known to stay wrong, because the first render can't match. Turn a case around with its fix.
describe('known differences', () => {
    const paris = { ...sameServer, timeZone: 'Europe/Paris' }
    const german = { ...sameServer, locale: 'de-DE' }
    const november = { ...sameServer, now: Date.UTC(2025, 10, 30) }
    const december = { ...sameServer, now: Date.UTC(2025, 11, 31) }

    // what is shown, and what is right
    it.each([
        // the numbers of a 24 hour clock have other positions
        [
            '<b-clockpicker inline :model-value="date" />',
            german,
            '[style*="translate(0px, -108px)"]',
            ['1'],
            ['12'],
        ],
        // the same moment is another day or hour
        [
            `<b-datepicker inline :model-value="new Date('2026-01-10T23:30Z')" />`,
            paris,
            part('datepicker.day', 'selected'),
            ['11'],
            ['10'],
        ],
        [
            `<b-datepicker inline :events="[new Date('2026-01-10T23:30Z')]" />`,
            paris,
            part('datepicker.day', 'hasEvent'),
            ['11'],
            ['10'],
        ],
        [
            `<b-clockpicker inline :min-time="new Date('2026-01-10T11:30Z')" />`,
            paris,
            `${part('clockpicker.number')}:not(.${CSS.escape(stateClass('clockpicker.number', 'disabled'))})`,
            [],
            ['11'],
        ],
        [
            `<b-clockpicker inline :model-value="new Date('2026-01-10T12:30Z')" />`,
            paris,
            part('clockpicker.number', 'selected'),
            ['1'],
            ['12'],
        ],
        // the browser is in another month
        [
            '<b-datepicker inline nearby-month-days nearby-selectable-month-days />',
            november,
            part('datepicker.day', 'otherMonth'),
            ['28', '29', '30', '31', '1', '2', '2', '3', '4', '5', '6', '7'],
            ['28', '29', '30', '31', '1', '2', '3', '4', '5', '6', '7'],
        ],
        [
            '<b-datepicker inline :events="[new Date(2026, 0, 12)]" />',
            december,
            part('datepicker.day', 'hasEvent'),
            [],
            ['12'],
        ],
        [
            '<b-datepicker inline :nearby-month-days="false" />',
            november,
            `.is-invisible, ${part('datepicker.day', 'otherMonth')}`,
            ['28', '29', '30', '31', '1', '2', '2', '3', '4', '5', '6', '7'],
            ['28', '29', '30', '31', '1', '2', '3', '4', '5', '6', '7'],
        ],
        // also in another year
        [
            '<b-datepicker inline :min-date="new Date(2025, 10, 10)" />',
            december,
            'option:disabled',
            [
                'January',
                'February',
                'March',
                'April',
                'May',
                'June',
                'July',
                'August',
                'September',
                'October',
            ],
            [],
            // newer Vue versions, such as 3.5.48, correct it
            true,
        ],
    ])('%s', async (template, server, selector, shown, right, canBeRight = false) => {
        const { host, mounted } = await takeOver(template, server)
        const texts = (root: Element) =>
            Array.from(root.querySelectorAll(selector), (el) => el.textContent!.trim())
        expect(texts(mounted)).toEqual(right)
        expect(canBeRight ? [shown, right] : [shown]).toContainEqual(texts(host))
    })

    it.each([
        '<b-datepicker inline :focused-date="date" nearby-month-days nearby-selectable-month-days />',
        '<b-datepicker inline :focused-date="date" :events="[new Date(2026, 0, 12)]" />',
        '<b-datepicker inline :focused-date="date" :nearby-month-days="false" />',
        '<b-datepicker inline :focused-date="date" :min-date="new Date(2025, 10, 10)" />',
        '<b-datepicker inline :focused-date="date" :max-date="new Date(2026, 0, 20)" />',
    ])('focused-date avoids those of another month: %s', async (template) => {
        const { problems, html, expected } = await takeOver(template, december)
        expect(problems).toEqual([])
        expect(html).toEqual(expected)
    })
})
