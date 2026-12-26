import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

import BLoading from '@components/loading/Loading.vue'
import BModal from '@components/modal/Modal.vue'
import BSidebar from '@components/sidebar/Sidebar.vue'

describe('overlayFocus', () => {
    afterEach(() => {
        vi.unstubAllGlobals()
        document.body.innerHTML = ''
    })

    // an app's test can end before a timer of the app closes the overlay
    it.each([
        ['modal', BModal],
        ['sidebar', BSidebar],
        ['loading', BLoading],
    ])('does nothing when a %s closes after the document is gone', async (_name, component) => {
        const errors: unknown[] = []
        const wrapper = mount(component as typeof BModal, {
            attachTo: document.body,
            props: { modelValue: true },
            global: { config: { errorHandler: (error) => errors.push(error) } },
        })
        await nextTick()
        vi.stubGlobal('document', undefined)
        vi.stubGlobal('window', undefined)
        await wrapper.setProps({ modelValue: false }).catch((error) => errors.push(error))
        await nextTick()
        expect(errors).toEqual([])
    })
})
