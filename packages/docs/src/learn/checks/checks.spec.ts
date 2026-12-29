import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount, RouterLinkStub } from '@vue/test-utils'
import { h } from 'vue'

import { LearnCheck, LearnChecks } from '.'
import { LESSON } from './lesson'
import type { CurrentLesson } from './lesson'

enableAutoUnmount(afterEach)

const next = { title: 'Second', page: 'learn/a/second' }

function mountChecks(changes?: Partial<CurrentLesson>) {
    const finish = vi.fn()
    const lesson = {
        title: 'First',
        trackId: 'a',
        isAllDone: false,
        next,
        isEnd: false,
        builds: 'a form',
        getFiles: () => ({}),
        finish,
    }
    const wrapper = mount(LearnChecks, {
        slots: { default: () => [h(LearnCheck, () => 'One'), h(LearnCheck, () => 'Two')] },
        global: {
            stubs: { RouterLink: RouterLinkStub },
            provide: changes && { [LESSON as symbol]: { ...lesson, ...changes } },
        },
    })
    return { wrapper, finish }
}

describe('LearnChecks', () => {
    it('finishes the lesson when all are ticked', async () => {
        const { wrapper, finish } = mountChecks({})
        const [one, two] = wrapper.findAll('input')
        await one.setValue(true)
        expect(finish).not.toHaveBeenCalled()
        await two.setValue(true)
        expect(finish).toHaveBeenCalledOnce()
        const status = wrapper.get('[role="status"]')
        expect(status.text()).toContain('Lesson done.')
        expect(status.text()).toContain('Next: Second')
    })

    it('says after the last lesson what the reader can do now', async () => {
        const { wrapper } = mountChecks({ isEnd: true })
        for (const input of wrapper.findAll('input')) await input.setValue(true)
        const text = wrapper.get('[role="status"]').text()
        expect(text).toContain('Track done. You built a form.')
        expect(text).toContain('Open in StackBlitz')
        expect(text).not.toContain('Next:')
        expect(text).not.toContain('all of Learn')
        const [certificate] = wrapper.findAllComponents(RouterLinkStub)
        expect(certificate.text()).toBe('Get your certificate')
        expect(certificate.props('to')).toEqual({
            name: 'learn/certificate',
            query: { track: 'a' },
        })
    })

    it('works without the page of a lesson', async () => {
        const { wrapper } = mountChecks()
        for (const input of wrapper.findAll('input')) await input.setValue(true)
        expect(wrapper.get('[role="status"]').text()).toBe('Lesson done.')
    })
})
