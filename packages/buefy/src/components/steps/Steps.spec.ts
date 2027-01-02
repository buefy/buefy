import { beforeEach, describe, expect, it } from 'vitest'
import { defineComponent } from 'vue'
import { mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import BSteps from '@components/steps/Steps.vue'
import BStepItem from '@components/steps/StepItem.vue'
import { part } from '../../../test-adapters/parts'

let wrapper: VueWrapper<InstanceType<typeof BSteps>>

describe('BSteps', () => {
    beforeEach(() => {
        wrapper = mount(BSteps, {
            props: {
                modelValue: 1,
            },
            slots: {
                // values must be specified to make the snapshot reproducible
                // I took them from the legacy snapshot
                default: `
                    <BStepItem value="14"></BStepItem>
                    <BStepItem value="16" :visible="false"></BStepItem>
                    <BStepItem value="18" :clickable="false"></BStepItem>
                `,
            },
            global: {
                components: { BStepItem },
            },
        })
    })

    it('is called', () => {
        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('BSteps')
    })

    it('render correctly', () => {
        expect(wrapper.html()).toMatchSnapshot()
    })

    it('emit input event with value when active step is modified', async () => {
        await wrapper.setData({ activeId: wrapper.vm.items[0].uniqueValue })

        const valueEmitted = wrapper.emitted<[number]>()['update:modelValue']

        expect(valueEmitted).toBeTruthy()
        expect(valueEmitted.length).toBe(1)
        expect(valueEmitted[0][0]).toBe(0)
    })

    it('manage next/previous listener', async () => {
        const first = 0
        const next = first + 2

        // First input
        await wrapper.setProps({ modelValue: 0 })

        expect(wrapper.vm.modelValue).toBe(0)

        expect(wrapper.vm.hasNext).toBeTruthy()
        wrapper.vm.next()

        await wrapper.vm.$nextTick() // Wait until $emits have been handled

        // Simulate v-model
        let emitted = wrapper.emitted<[number]>()['update:modelValue']
        await wrapper.setProps({ modelValue: emitted[emitted.length - 1][0] })

        emitted = wrapper.emitted<[number]>()['update:modelValue']

        expect(emitted).toBeTruthy()
        expect(emitted.length).toBe(1)
        expect(emitted[0][0]).toBe(next)

        expect(wrapper.vm.hasNext).toBeFalsy()

        wrapper.vm.next()

        await wrapper.vm.$nextTick() // Wait until $emits have been handled

        // Simulate v-model
        emitted = wrapper.emitted<[number]>()['update:modelValue']
        await wrapper.setProps({ modelValue: emitted[emitted.length - 1][0] })

        emitted = wrapper.emitted<[number]>()['update:modelValue']
        expect(emitted.length).toBe(1) // To still be

        expect(wrapper.vm.hasPrev).toBeTruthy()
        wrapper.vm.prev()

        await wrapper.vm.$nextTick() // Wait until $emits have been handled

        // Simulate v-model
        emitted = wrapper.emitted<[number]>()['update:modelValue']
        await wrapper.setProps({ modelValue: emitted[emitted.length - 1][0] })

        emitted = wrapper.emitted<[number]>()['update:modelValue']
        expect(emitted.length).toBe(2)
        expect(emitted[1][0]).toBe(first)
        expect(wrapper.vm.hasPrev).toBeFalsy()

        wrapper.vm.prev()
        await wrapper.vm.$nextTick() // Wait until $emits have been handled

        emitted = wrapper.emitted<[number]>()['update:modelValue']
        expect(emitted.length).toBe(2) // To still be
    })

    it('manage wrapper classes as expected', async () => {
        let wrapperClasses = wrapper.vm.wrapperClasses[1] as Record<string, boolean>
        expect(wrapperClasses['is-vertical']).toBeFalsy()

        await wrapper.setProps({ vertical: true })
        wrapperClasses = wrapper.vm.wrapperClasses[1] as Record<string, boolean>
        expect(wrapperClasses['is-vertical']).toBeTruthy()

        await wrapper.setProps({ position: 'is-right' })
        wrapperClasses = wrapper.vm.wrapperClasses[1] as Record<string, boolean>
        expect(wrapperClasses['is-right']).toBeTruthy()
    })

    it('preserves DOM order when a step is inserted via splice (v-for)', async () => {
        const WrapperComp = defineComponent({
            components: { BSteps, BStepItem },
            data() {
                return { steps: ['step0', 'step2'] }
            },
            template: `
                <BSteps>
                    <BStepItem v-for="s in steps" :key="s" :value="s" />
                </BSteps>`,
        })

        const root = mount(WrapperComp)
        const stepsVm = root.findComponent(BSteps).vm

        expect(stepsVm.items.map((i) => i.uniqueValue)).toEqual(['step0', 'step2'])

        await root.setData({ steps: ['step0', 'step1', 'step2'] })

        expect(stepsVm.items.map((i) => i.uniqueValue)).toEqual(['step0', 'step1', 'step2'])
    })

    describe('with the keyboard', () => {
        const mountSteps = () =>
            mount(BSteps, {
                props: { ariaPreviousLabel: 'Previous', ariaNextLabel: 'Next' },
                slots: {
                    default: `
                        <BStepItem value="a" label="A" />
                        <BStepItem value="b" label="B" />
                        <BStepItem value="c" label="C" clickable />`,
                },
                global: { components: { BStepItem } },
            })
        type Steps = ReturnType<typeof mountSteps>
        const reachable = (steps: Steps) =>
            steps
                .findAll('[role="button"][tabindex="0"]')
                .map((button) => button.attributes('aria-label') ?? button.text())
        const current = (steps: Steps) =>
            steps.findAll('[aria-current="step"]').map((step) => step.text())

        it('reaches the buttons and the steps that can be clicked', async () => {
            const steps = mountSteps()
            await steps.vm.$nextTick()
            expect(reachable(steps)).toEqual(['C', 'Next'])
            expect(current(steps)).toEqual(['A'])

            steps.vm.next()
            await steps.vm.$nextTick()
            expect(reachable(steps)).toEqual(['A', 'C', 'Previous', 'Next'])
            expect(current(steps)).toEqual(['B'])
        })

        it.each(['Enter', ' '])('moves with the key "%s"', async (key) => {
            const steps = mountSteps()
            const [previous, next] = steps.findAll(`${part('steps.navigation')} a`)

            await next.trigger('keydown', { key })
            expect(current(steps)).toEqual(['B'])
            // a held key moves only once, as with native buttons
            await next.trigger('keydown', { key, repeat: true })
            expect(current(steps)).toEqual(['B'])
            await next.trigger('keydown', { key })
            expect(current(steps)).toEqual(['C'])
            expect(next.attributes()).toMatchObject({ 'aria-disabled': 'true', tabindex: '-1' })

            await previous.trigger('keydown', { key })
            expect(current(steps)).toEqual(['B'])

            const [a] = steps.findAll(part('steps.link'))
            await a.trigger('keydown', { key })
            expect(current(steps)).toEqual(['A'])

            // a later step can't be clicked by default
            await steps.findAll(part('steps.link'))[1].trigger('keydown', { key })
            expect(current(steps)).toEqual(['A'])
        })
    })
})
