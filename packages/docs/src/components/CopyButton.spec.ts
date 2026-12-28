import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'

import CopyButton from './CopyButton.vue'

afterEach(() => vi.unstubAllGlobals())

it.each([
    ['✓ Copied', 'Copied to clipboard', { writeText: async () => {} }],
    ['Could not copy', 'Could not copy: the browser does not allow it', undefined],
])('says "%s"', async (label, status, clipboard) => {
    vi.stubGlobal('navigator', { ...navigator, clipboard })
    const wrapper = mount(CopyButton, { props: { text: 'npm install buefy' } })
    await wrapper.get('button').trigger('click')
    await flushPromises()
    expect(wrapper.get('button').text()).toBe(label)
    expect(wrapper.get('[role="status"]').text()).toBe(status)
})
