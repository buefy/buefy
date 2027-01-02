import { shallowMount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import BUpload from '@components/upload/Upload.vue'
import { part } from '../../../test-adapters/parts'

let wrapper: VueWrapper<InstanceType<typeof BUpload>>

describe('BUpload', () => {
    beforeEach(() => {
        wrapper = shallowMount(BUpload)
    })

    it('is called', () => {
        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('BUpload')
    })

    it('render correctly', () => {
        expect(wrapper.html()).toMatchSnapshot()
    })

    // #4124: the drop target is often an element inside the slot, not the input
    describe('with drag-drop', () => {
        const dropOn = async (target: ReturnType<VueWrapper['find']>, files: File[]) => {
            await target.trigger('drop', { dataTransfer: { files } })
        }

        it('emits update:modelValue when a file is dropped on slot content', async () => {
            const file = new File(['solid'], 'mesh.stl')
            const wrapper = shallowMount(BUpload, {
                props: { dragDrop: true, accept: '.stl' },
                slots: { default: '<p class="drop-hint"><span class="icon">icon</span></p>' },
            })
            await dropOn(wrapper.find('.drop-hint .icon'), [file])
            expect(wrapper.emitted('update:modelValue')).toEqual([[file]])
        })

        it('emits all dropped files when multiple', async () => {
            const files = [new File(['a'], 'a.stl'), new File(['b'], 'b.stl')]
            const wrapper = shallowMount(BUpload, {
                props: { dragDrop: true, multiple: true },
                slots: { default: '<span class="icon">icon</span>' },
            })
            await dropOn(wrapper.find('.icon'), files)
            expect(wrapper.emitted('update:modelValue')).toEqual([[files]])
        })

        it('ignores a file that does not match accept', async () => {
            const wrapper = shallowMount(BUpload, {
                props: { dragDrop: true, accept: '.stl' },
                slots: { default: '<span class="icon">icon</span>' },
            })
            await dropOn(wrapper.find('.icon'), [new File(['x'], 'photo.png')])
            expect(wrapper.emitted('update:modelValue')).toBeUndefined()
        })
    })

    describe('accept', () => {
        const file = (name: string, type = '') => new File(['a'], name, { type })
        const svg = file('a.svg', 'image/svg+xml')
        const png = file('a.PNG', 'image/png')
        const csv = file('a.csv', 'text/csv')

        it.each([
            ['image/svg+xml', svg, true],
            ['image/svg+xml', png, false],
            ['image/*', svg, true],
            ['image/*', csv, false],
            ['IMAGE/PNG', png, true],
            ['IMAGE/*', png, true],
            ['.png', png, true],
            ['.jpg, .csv', csv, true],
            ['image/png,.csv', csv, true],
            ['*/*', csv, true],
            ['*', csv, true],
            ['image/png', file('a.png'), false],
            // not valid, but it always worked
            ['image', png, true],
        ])('%s: case %#', async (accept, dropped, isAccepted) => {
            const wrapper = shallowMount(BUpload, { props: { dragDrop: true, accept } })
            const dataTransfer = { files: [dropped] }
            await wrapper.get(part('upload.dropzone')).trigger('drop', { dataTransfer })
            expect(wrapper.emitted('update:modelValue')).toEqual(
                isAccepted ? [[dropped]] : undefined,
            )
            expect(wrapper.emitted('invalid')).toEqual(isAccepted ? undefined : [[]])
        })
    })

    describe('with fallthrough attributes', () => {
        const attrs = {
            class: 'fallthrough-class',
            style: 'font-size: 2rem;',
            id: 'fallthrough-id',
        }

        it('should apply class, style, and id to the root <label> element if compatFallthrough is true (default)', () => {
            const wrapper = shallowMount(BUpload, { attrs })

            const root = wrapper.find(part('upload'))
            expect(root.classes(attrs.class)).toBe(true)
            expect(root.attributes('style')).toBe(attrs.style)
            expect(root.attributes('id')).toBe(attrs.id)

            const input = wrapper.find({ ref: 'input' })
            expect(input.classes(attrs.class)).toBe(false)
            expect(input.attributes('style')).toBeUndefined()
            expect(input.attributes('id')).toBeUndefined()
        })

        it('should apply class, style, and id to the underlying <input> element if compatFallthrough is false', () => {
            const wrapper = shallowMount(BUpload, {
                attrs,
                props: {
                    compatFallthrough: false,
                },
            })

            const root = wrapper.find(part('upload'))
            expect(root.classes(attrs.class)).toBe(false)
            expect(root.attributes('style')).toBeUndefined()
            expect(root.attributes('id')).toBeUndefined()

            const input = wrapper.find({ ref: 'input' })
            expect(input.classes(attrs.class)).toBe(true)
            expect(input.attributes('style')).toBe(attrs.style)
            expect(input.attributes('id')).toBe(attrs.id)
        })
    })
})
