import { flushPromises, mount, shallowMount } from '@vue/test-utils'
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as helpers from '../../utils/helpers'
import BImage from './Image.vue'
import { part } from '../../../test-adapters/parts'

const snapshotOptions = {
    global: {
        stubs: {
            // expands transition
            transition: false,
        },
    },
}

describe('BImage', () => {
    const originalClientWidth = Object.getOwnPropertyDescriptor(Element.prototype, 'clientWidth')!
    const clientWidth = 500
    beforeEach(() => {
        Object.defineProperty(Element.prototype, 'clientWidth', {
            configurable: true,
            value: clientWidth,
        })
    })
    afterAll(() => {
        Object.defineProperty(Element.prototype, 'clientWidth', originalClientWidth)
    })

    it('is called', () => {
        const wrapper = shallowMount(BImage)
        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('BImage')
    })

    it('render correctly', async () => {
        const wrapper = shallowMount(BImage, snapshotOptions)

        await wrapper.vm.$nextTick() // waits for DOM updates

        expect(wrapper.html()).toMatchSnapshot()
    })

    it('render placeholder correctly', async () => {
        const baseName = 'my-image-source'
        const alt = 'Alt text'
        const placeholder = `${baseName}.png`
        const src = `${baseName}.webp`
        const wrapper = shallowMount(BImage, {
            ...snapshotOptions,
            props: {
                alt,
                placeholder,
                src,
            },
        })

        await wrapper.vm.$nextTick() // waits for DOM updates

        expect(wrapper.html()).toMatchSnapshot()
    })

    it('compute the image src as expected', async () => {
        const baseName = 'my-image-source'
        const src = `${baseName}.webp`
        const wrapper = shallowMount(BImage, {
            props: {
                src,
            },
        })
        const vm = wrapper.vm

        expect(vm.computedSrc).toBe(src)

        let webpFallback = '.jpg'
        await wrapper.setProps({
            webpFallback,
        })
        expect(vm.computedSrc).toBe(`${baseName}${webpFallback}`)

        webpFallback = 'a-complete-image-source.png'
        await wrapper.setProps({
            webpFallback,
        })
        expect(vm.computedSrc).toBe(webpFallback)
    })

    it('compute the placeholder src as expected', async () => {
        const baseName = 'my-image-source'
        const placeholder = `${baseName}.webp`
        const wrapper = shallowMount(BImage, {
            props: {
                placeholder,
            },
        })
        const vm = wrapper.vm

        expect(vm.computedPlaceholder).toBe(placeholder)

        const webpFallback = '.jpg'
        await wrapper.setProps({
            webpFallback,
        })
        expect(vm.computedPlaceholder).toBe(`${baseName}${webpFallback}`)
    })

    it('compute the srcset as expected', async () => {
        const baseName = 'my-image-source'
        const ext = '.webp'
        const src = `${baseName}${ext}`
        let srcset = `${src} 100w, ${src} 500w`
        const wrapper = shallowMount(BImage, {
            props: {
                src,
                srcset,
            },
        })
        const vm = wrapper.vm

        expect(vm.computedSrcset).toBe(srcset)
        expect(vm.computedSizes).toBe(`${clientWidth}px`)

        const webpFallback = '.jpg'
        srcset = `${baseName}${webpFallback} 100w, ${baseName}${webpFallback} 500w`
        await wrapper.setProps({
            webpFallback,
        })
        expect(vm.computedSrcset).toBe(srcset)

        srcset = `${baseName}-200${webpFallback} 200w,${baseName}-500${webpFallback} 500w`
        await wrapper.setProps({
            srcset: undefined,
            srcsetSizes: [200, 500],
        })
        expect(vm.computedSrcset).toBe(srcset)

        srcset = `${baseName}${webpFallback}?s=200 200w,${baseName}${webpFallback}?s=500 500w`
        await wrapper.setProps({
            srcsetFormatter: (src, size) => `${src}?s=${size}`,
        })
        expect(vm.computedSrcset).toBe(srcset)
    })

    it.each([
        // drawn with a style, although Bulma has a class for it
        ['2by1', 'padding-top: 50%;'],
        ['3by1', undefined],
        ['b2y1', undefined],
    ])('keeps the style of ratio "%s"', (ratio, style) => {
        const image = mount(BImage, { props: { src: '/a.png', ratio, lazy: false } })

        expect(image.find('figure').attributes('style')).toBe(style)
    })

    it.each([
        ['2by1', ['image'], true],
        ['3by1', ['image', 'is-3by1'], true],
        ['b2y1', ['image'], false],
    ])('keeps the classes of ratio "%s"', (ratio, classes, hasRatio) => {
        const image = mount(BImage, { props: { src: '/a.png', ratio, lazy: false } })
        const figure = image.find('figure')

        expect(figure.classes().filter((name) => !name.startsWith('b-'))).toEqual(classes)
        expect(image.find('img').classes('has-ratio')).toBe(hasRatio)
    })

    it('manage ratio as expected', async () => {
        const src = 'my-image-source.webp'
        let ratio: string
        const wrapper = shallowMount(BImage, {
            props: {
                src,
            },
        })
        const vm = wrapper.vm

        expect(vm.imgClasses['has-ratio']).toBeFalsy()

        ratio = '16by9'
        await wrapper.setProps({
            ratio,
        })
        expect(vm.imgClasses['has-ratio']).toBeTruthy()
        expect(vm.figureClasses[`is-${ratio}`]).toBeTruthy()

        ratio = '16by8'
        await wrapper.setProps({
            ratio,
        })
        expect(vm.imgClasses['has-ratio']).toBeTruthy()
        expect(vm.figureStyles?.paddingTop).toBe(`${(8 / 16) * 100}%`)
    })

    it('adds custom class to image as expected', () => {
        const src = 'my-image-source.webp'
        const customClass = 'my-custom-class'
        const wrapper = shallowMount(BImage, {
            props: {
                src,
                customClass,
            },
        })
        const vm = wrapper.vm

        expect(vm.imgClasses['my-custom-class']).toBeTruthy()
    })

    it('reset events before destroy', () => {
        window.removeEventListener = vi.fn()

        const wrapper = shallowMount(BImage)
        wrapper.unmount()

        expect(window.removeEventListener).toBeCalledWith('resize', expect.any(Function))
    })

    describe('has caption', () => {
        it('as last element', async () => {
            const wrapper = shallowMount(BImage, {
                ...snapshotOptions,
                slots: {
                    caption: ['<div>This is a caption</div>'],
                },
            })

            await wrapper.vm.$nextTick() // waits for DOM updates

            expect(wrapper.html()).toMatchSnapshot()
        })

        it('as first element', async () => {
            const wrapper = shallowMount(BImage, {
                ...snapshotOptions,
                slots: {
                    caption: ['<div>This is a caption</div>'],
                },
                props: {
                    captionFirst: true,
                },
            })

            await wrapper.vm.$nextTick() // waits for DOM updates

            expect(wrapper.html()).toMatchSnapshot()
        })
    })

    describe('when `src` changes or fails', () => {
        const mockWebp = (supported: boolean) =>
            vi.spyOn(helpers, 'isWebpSupported').mockResolvedValue(supported)

        afterEach(() => {
            vi.restoreAllMocks()
        })

        it('should show a new `src` after an earlier one failed', async () => {
            const wrapper = mount(BImage, { props: { src: 'a.png', srcFallback: 'f.png' } })
            await wrapper.get('img').trigger('error')
            expect(wrapper.get('img').attributes('src')).toBe('f.png')

            await wrapper.setProps({ src: 'b.png' })
            expect(wrapper.get('img').attributes('src')).toBe('b.png')

            await wrapper.get('img').trigger('error')
            expect(wrapper.get('img').attributes('src')).toBe('f.png')
        })

        it('should show the placeholder until a new `src` is loaded', async () => {
            const wrapper = mount(BImage, {
                props: { src: 'a.png', srcFallback: 'f.png', placeholder: 'p.png' },
            })
            const image = () => wrapper.get(part('image.img'))
            const hasPlaceholder = () => wrapper.find(part('image.placeholder')).exists()
            expect(hasPlaceholder()).toBe(true)
            await image().trigger('load')
            expect(hasPlaceholder()).toBe(false)

            await wrapper.setProps({ src: 'b.png' })
            expect(hasPlaceholder()).toBe(true)
            await image().trigger('error')
            expect(image().attributes('src')).toBe('f.png')
            expect(hasPlaceholder()).toBe(true)
            await image().trigger('load')
            expect(hasPlaceholder()).toBe(false)
        })

        it('should show the placeholder slot until a new `src` is loaded', async () => {
            const wrapper = mount(BImage, {
                props: { src: 'a.png' },
                slots: { placeholder: '<i class="waiting" />' },
            })
            await wrapper.get('img').trigger('load')
            expect(wrapper.find('.waiting').exists()).toBe(false)
            await wrapper.setProps({ src: 'b.png' })
            expect(wrapper.find('.waiting').exists()).toBe(true)
        })

        // the browser loads nothing then, so no `load` would hide the placeholder
        it('should not show the placeholder when the same image stays', async () => {
            mockWebp(false)
            const wrapper = mount(BImage, {
                props: { src: 'a.webp', webpFallback: 'f.png', placeholder: 'p.png' },
            })
            await flushPromises()
            await wrapper.get(part('image.img')).trigger('load')
            await wrapper.setProps({ src: 'b.webp' })
            expect(wrapper.get('img').attributes('src')).toBe('f.png')
            expect(wrapper.find(part('image.placeholder')).exists()).toBe(false)
        })

        it('should not let `srcset` override `srcFallback`', async () => {
            const srcset = 'a.png 1x, a2.png 2x'
            const wrapper = mount(BImage, {
                props: { src: 'a.png', srcset, srcFallback: 'f.png' },
            })
            expect(wrapper.get('img').attributes('srcset')).toBe(srcset)

            await wrapper.get('img').trigger('error')
            expect(wrapper.get('img').attributes('src')).toBe('f.png')
            expect(wrapper.get('img').attributes('srcset')).toBeUndefined()

            await wrapper.setProps({ srcset: 'b.png 1x' })
            expect(wrapper.get('img').attributes('srcset')).toBe('b.png 1x')
        })

        it('should keep `srcset` after a failure without `srcFallback`', async () => {
            const wrapper = mount(BImage, { props: { src: 'a.png', srcset: 'a.png 1x' } })
            await wrapper.get('img').trigger('error')
            expect(wrapper.get('img').attributes('srcset')).toBe('a.png 1x')
        })

        it.each([
            [true, 'b.webp'],
            [false, 'b.jpg'],
        ])('should show a WebP `src` set later (supported: %s)', async (supported, expected) => {
            mockWebp(supported)
            const wrapper = mount(BImage, { props: { src: 'a.png', webpFallback: '.jpg' } })
            await wrapper.setProps({ src: 'b.webp' })
            await flushPromises()
            expect(wrapper.get('img').attributes('src')).toBe(expected)
        })

        it('should show a WebP placeholder when `src` has another format', async () => {
            mockWebp(true)
            const wrapper = mount(BImage, { props: { src: 'a.png', placeholder: 'p.webp' } })
            await flushPromises()
            expect(wrapper.get(part('image.placeholder')).attributes('src')).toBe('p.webp')
        })
    })
})
