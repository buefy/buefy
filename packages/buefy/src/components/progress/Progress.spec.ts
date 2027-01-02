import { mount, shallowMount } from '@vue/test-utils'
import type { Component } from 'vue'
import BProgress from '@components/progress/Progress.vue'
import { describe, expect, it, vi } from 'vitest'
import { part } from '../../../test-adapters/parts'

describe('BProgress', () => {
    it('is called', () => {
        const wrapper = shallowMount(BProgress)
        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('BProgress')
    })

    it('render correctly', () => {
        const wrapper = shallowMount(BProgress)

        expect(wrapper.html()).toMatchSnapshot()
    })

    describe('with attributes of the app', () => {
        const mountProgress = (attrs: Record<string, unknown>, slots = {}) => {
            const wrapper = mount(BProgress, { props: { value: 40 }, attrs, slots })
            return { wrapper, progress: wrapper.find('progress') }
        }

        it.each(['aria-label', 'aria-labelledby', 'aria-describedby', 'aria-valuetext'])(
            'puts %s on the <progress>, also when it changes',
            async (name) => {
                const { wrapper, progress } = mountProgress({ [name]: 'a' })
                expect(progress.attributes(name)).toBe('a')
                expect(wrapper.attributes(name)).toBeUndefined()
                await wrapper.setProps({ [name]: 'b' })
                expect(progress.attributes(name)).toBe('b')
                await wrapper.setProps({ [name]: undefined })
                expect(progress.attributes(name)).toBeUndefined()
            },
        )

        it('leaves all others on the wrapper', async () => {
            const onClick = vi.fn()
            const attrs = { id: 'a', class: 'b', style: 'color: red;', title: 'c', 'data-d': 'd' }
            const { wrapper, progress } = mountProgress({
                ...attrs,
                'aria-hidden': 'true',
                onClick,
            })
            expect(wrapper.attributes()).toEqual({
                ...attrs,
                class: expect.stringMatching(/ b$/),
                'aria-hidden': 'true',
            })
            expect(wrapper.element.matches(part('progress'))).toBe(true)
            expect(Object.keys(progress.attributes()).sort()).toEqual(['class', 'max', 'value'])
            await wrapper.trigger('click')
            expect(onClick).toHaveBeenCalledTimes(1)
        })

        it.each([
            ['with a role', { role: 'group' }, {}],
            ['with the `bar` slot', {}, { bar: () => 'bars' }],
        ])('leaves the name on a wrapper %s', (_, attrs, slots) => {
            const { wrapper } = mountProgress({ ...attrs, 'aria-label': 'Files' }, slots)
            expect(wrapper.attributes('aria-label')).toBe('Files')
            expect(wrapper.findAll('[aria-label]')).toHaveLength(1)
        })

        // also those that get no name, or whose template doesn't know that one can move
        it.each([
            ['extends', { extends: BProgress }],
            ['mixins', { mixins: [BProgress] }],
        ])('gives a component with its own template all of them: %s', async (_, own) => {
            const Own = { ...own, template: '<p class="own"><progress /></p>' } as Component
            const attrs = { class: 'b', style: 'color: red;', 'data-d': 'd' }
            for (const name of [{}, { 'aria-label': 'Files' }]) {
                const wrapper = mount(Own, { attrs: { ...attrs, ...name } })
                const all = { ...attrs, ...name, class: 'own b' }
                expect(wrapper.attributes()).toEqual(all)
                await wrapper.setProps({ value: 3 } as object)
                expect(wrapper.attributes()).toEqual(all)
            }
        })

        it('works in a component that extends it without a template', () => {
            const Own = { extends: BProgress } as Component
            const wrapper = mount(Own, { attrs: { class: 'b', 'aria-label': 'Files' } })
            expect(wrapper.classes()).toContain('b')
            expect(wrapper.attributes('aria-label')).toBeUndefined()
            expect(wrapper.find('progress').attributes('aria-label')).toBe('Files')
        })
    })

    it('add value attribute when a value is passed', async () => {
        const value = 50
        const wrapper = shallowMount(BProgress)
        await wrapper.setProps({ value })

        expect(wrapper.find(part('progress.native')).attributes().value).toEqual(`${value}`)
    })

    describe('Passing a value prop', () => {
        it('remove value attribute to the <progress> element', async () => {
            const wrapper = shallowMount(BProgress, {
                props: { value: undefined },
            })

            await wrapper.vm.$nextTick()
            expect(wrapper.find(part('progress.native')).attributes().value).toEqual(undefined)
        })

        describe('Passing true to show-value prop', () => {
            it('adds a help <p> element in the root div.progress-wrapper when "show-value" prop is true', () => {
                const value = 50
                const wrapper = shallowMount(BProgress, {
                    props: {
                        value,
                        showValue: true,
                    },
                })
                expect(
                    wrapper.find(`${part('progress')} > p${part('progress.value')}`).text(),
                ).toEqual(`${value}`)
            })

            it('display the value as percent when passing "percent" for the format prop', async () => {
                const value = 50
                const max = 100
                const format = 'percent'
                const wrapper = shallowMount(BProgress, {
                    props: {
                        value,
                        max,
                        format,
                        showValue: true,
                        locale: 'en-US',
                    },
                })

                await wrapper.vm.$nextTick()
                expect(wrapper.find(part('progress.native')).text()).toEqual(
                    `${(value * max) / 100}%`,
                )
            })

            it('display the trailing zeroes when setting the keepTrailingZeroes prop', () => {
                const value = 50
                const keepTrailingZeroes = true
                const wrapper = shallowMount(BProgress, {
                    props: {
                        value,
                        keepTrailingZeroes,
                        showValue: true,
                    },
                })

                expect(wrapper.find(part('progress.native')).text()).toEqual(`${value}.00`)
            })
        })
    })
})
