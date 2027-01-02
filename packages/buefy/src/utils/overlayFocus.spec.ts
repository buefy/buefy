import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

import BAutocomplete from '@components/autocomplete/Autocomplete.vue'
import BLoading from '@components/loading/Loading.vue'
import BModal from '@components/modal/Modal.vue'
import BSidebar from '@components/sidebar/Sidebar.vue'
import { part } from '../../test-adapters/parts'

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

    // the browser sends the `focus` event only when the user returns to the window
    it('keeps a list closed if the window gets the focus later', async () => {
        const wrapper = mount(
            {
                components: { BAutocomplete, BModal },
                props: { open: Boolean },
                template: `<b-autocomplete :data="['a']" open-on-focus /><b-modal :model-value="open" />`,
            },
            { attachTo: document.body, global: { stubs: { transition: false } } },
        )
        const input = wrapper.get('input').element
        const list = wrapper.getComponent(BAutocomplete).vm
        input.focus()
        expect(list.isActive).toBe(true)
        list.isActive = false
        await wrapper.setProps({ open: true })
        input.blur()

        const focus = vi.spyOn(input, 'focus').mockImplementation(() => {
            vi.spyOn(document, 'activeElement', 'get').mockReturnValue(input)
        })
        vi.spyOn(document, 'hasFocus').mockReturnValue(false)
        await wrapper.setProps({ open: false })
        expect(focus).toHaveBeenCalled()
        vi.restoreAllMocks()
        input.focus()
        expect(list.isActive).toBe(false)

        await new Promise((resolve) => setTimeout(resolve))
        input.blur()
        input.focus()
        expect(list.isActive).toBe(true)
        wrapper.unmount()
    })

    it('focuses the modal below if the button that opened the dialog is gone', async () => {
        const wrapper = mount(
            {
                components: { BModal },
                props: { dialog: Boolean, removed: Boolean },
                template: `
                    <b-modal :model-value="true" :trap-focus="false">
                        <button v-if="!removed" id="open">Open</button>
                    </b-modal>
                    <b-modal :model-value="dialog"><button id="ok">OK</button></b-modal>`,
            },
            { attachTo: document.body, global: { stubs: { transition: false } } },
        )
        await nextTick()
        document.getElementById('open')!.focus()
        await wrapper.setProps({ dialog: true })
        document.getElementById('ok')!.focus()

        await wrapper.setProps({ removed: true })
        await wrapper.setProps({ dialog: false })
        await nextTick()
        expect(document.activeElement).toBe(wrapper.getComponent(BModal).get(part('modal')).element)
        wrapper.unmount()
    })
})
