import { afterEach, beforeEach, expect, it, vi } from 'vitest'

let carbonAd: typeof import('./carbonAd')
const script = () => document.querySelector<HTMLScriptElement>('#_carbonads_js')!
const addPlace = () => document.body.appendChild(document.createElement('div'))
const addAd = () => script().insertAdjacentHTML('afterend', '<div id="carbonads"></div>')

beforeEach(async () => {
    vi.useFakeTimers()
    document.body.innerHTML = ''
    // The ad stays until the page reloads
    vi.resetModules()
    carbonAd = await import('./carbonAd')
})
afterEach(() => {
    vi.useRealTimers()
})

it('moves the same ad to another place, also while it loads', () => {
    const first = addPlace()
    carbonAd.showAd(first)
    const loading = script()
    expect(loading.src).toContain('https://cdn.carbonads.com/')
    first.remove()
    const second = addPlace()
    carbonAd.showAd(second)
    expect(document.querySelectorAll('#_carbonads_js')).toHaveLength(1)
    expect(second.contains(loading)).toBe(true)
})

it('keeps the ad that arrives after the script', () => {
    carbonAd.showAd(addPlace())
    script().dispatchEvent(new Event('load'))
    addAd()
    vi.runAllTimers()
    expect(carbonAd.isAdMissing.value).toBe(false)
})

it('gives up when the script brings no ad', () => {
    carbonAd.showAd(addPlace())
    script().dispatchEvent(new Event('load'))
    expect(carbonAd.isAdMissing.value).toBe(false)
    vi.runAllTimers()
    expect(carbonAd.isAdMissing.value).toBe(true)
})

it('gives up at once when the script is blocked', () => {
    carbonAd.showAd(addPlace())
    script().dispatchEvent(new Event('error'))
    expect(carbonAd.isAdMissing.value).toBe(true)
})

it('gives up at once when the script runs on a page without a place', () => {
    const place = addPlace()
    carbonAd.showAd(place)
    const loading = script()
    place.remove()
    loading.dispatchEvent(new Event('load'))
    expect(carbonAd.isAdMissing.value).toBe(true)
})
