import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import ExCardTemplate from './ExCardTemplate.vue'

// the example has an interval
beforeEach(() => {
    vi.useFakeTimers()
})
afterEach(() => {
    vi.useRealTimers()
})

it('has a header that does not claim to be a button, because it does nothing', () => {
    const header = mount(ExCardTemplate).get('.card-header')
    expect(header.attributes()).toEqual({ class: 'card-header' })
})
