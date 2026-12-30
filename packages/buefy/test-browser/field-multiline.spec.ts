import { page } from 'vitest/browser'
import { afterEach, describe, expect, it } from 'vitest'

import { mount } from './mount'

const rect = (selector: string) => document.querySelector(selector)!.getBoundingClientRect()

afterEach(async () => {
    document.documentElement.dir = ''
    await page.viewport(1200, 800)
})

describe.each(['ltr', 'rtl'])('a group with several lines, %s', (dir) => {
    const text = 'Use transition (fade) when toggling the details of a row'

    it.each([320, 360, 390, 768, 1024, 1366])('wraps a long text at %ipx', async (viewport) => {
        document.documentElement.dir = dir
        await page.viewport(viewport, 800)
        mount(`
            <div id="box" style="width: 280px">
                <b-field grouped group-multiline>
                    <div class="control"><b-switch>${text}</b-switch></div>
                    <b-field><b-checkbox>${text}</b-checkbox></b-field>
                </b-field>
            </div>`)
        for (const item of ['.switch', '.b-checkbox']) {
            expect(rect(item).left).toBeGreaterThanOrEqual(rect('#box').left - 0.5)
            expect(rect(item).right).toBeLessThanOrEqual(rect('#box').right + 0.5)
        }
        expect(rect('.switch').height).toBeGreaterThan(30)
    })

    it('moves an item to the next line before its text wraps', async () => {
        document.documentElement.dir = dir
        mount(`
            <div style="width: 400px">
                <b-field grouped group-multiline>
                    <div class="control" id="first"><b-switch>A text of some length</b-switch></div>
                    <div class="control" id="second"><b-switch>A text of some length</b-switch></div>
                </b-field>
            </div>`)
        expect(rect('#second').top).toBeGreaterThanOrEqual(rect('#first').bottom)
        expect(rect('#second').height).toBe(rect('#first').height)
        expect(rect('#first').height).toBeLessThan(30)
    })
})

it('lets an app limit the width of an item with one class', () => {
    const style = document.createElement('style')
    style.textContent = '.qty { max-width: 8rem }'
    document.head.prepend(style)
    mount(`<div style="width: 400px"><b-field grouped group-multiline>
        <div class="control qty"><b-input /></div>
        <b-field class="qty"><b-input /></b-field>
    </b-field></div>`)
    const widths = [...document.querySelectorAll('.qty')].map(
        (item) => item.getBoundingClientRect().width,
    )
    style.remove()
    expect(widths).toEqual([128, 128])
})
