import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import Buefy, { BDropdown } from 'buefy'
import { nextTick, reactive } from 'vue'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { handOverExample } from '@/learn/handOver'
import type { LiveProject } from '@/learn/useProject'
import type { LiveCode } from '@/learn/useSfcCompiler'
import Playground from './Playground.vue'

vi.mock('@/learn/compilerClient', () => ({
    createCompilerClient: () => ({
        prepare: async () => {},
        compile: async () => ({ problems: [{ kind: 'compile', message: 'none here' }] }),
        dispose() {},
        stop() {},
    }),
}))
// jsdom has no streams that unpack, so the hash is the code itself
vi.mock('@/learn/shareUrl', () => ({
    encodeCode: async ({ files }: { files: Record<string, string> }) => '#code=' + files['App.vue'],
    decodeCode: async (hash: string) => ({
        files: { 'App.vue': hash.slice(6) },
        open: 'App.vue',
        version: null,
    }),
}))

const offerUndo = vi.fn<(message: string, undo: () => void) => void>()
const CodeWork = {
    props: ['project', 'live', 'version'],
    methods: { offerUndo },
    template: '<div />',
}

const route = reactive({ name: 'playground', fullPath: '/playground', hash: '' })
vi.mock('vue-router', () => ({ useRoute: () => route }))

beforeEach(() => {
    offerUndo.mockClear()
    window.history.replaceState(null, '', '/playground')
})
enableAutoUnmount(afterEach)

function open() {
    const wrapper = mount(Playground, { global: { plugins: [Buefy], stubs: { CodeWork } } })
    const work = wrapper.getComponent(CodeWork)
    const { project, live } = work.props() as { project: LiveProject; live: LiveCode }
    const edit = (files: Record<string, string>, path?: string) => project.load(files, path)
    const openExample = (name: string) =>
        wrapper.getComponent(BDropdown).vm.$emit('update:modelValue', name)
    async function openLink(code: string) {
        window.history.replaceState(null, '', '#code=' + code)
        window.dispatchEvent(new Event('hashchange'))
        await flushPromises()
    }
    const version = () => work.props('version') as string
    return { wrapper, project, live, edit, openExample, openLink, version }
}

const own = { 'App.vue': 'mine', 'components/Row.vue': 'row' }

it('brings back own code after an example', async () => {
    const { project, live, edit, openExample, version } = open()
    edit(own, 'components/Row.vue')
    await nextTick()
    const before = version()
    openExample('Empty')
    await nextTick()
    expect(project.files.value).not.toEqual(own)
    // Another history, so Ctrl+Z can't mix the two
    expect(version()).not.toBe(before)

    const [message, undo] = offerUndo.mock.calls[0]
    expect(message).toBe('“Empty” has replaced your code.')
    undo()
    await flushPromises()
    expect(project.files.value).toEqual(own)
    expect(project.open.value).toBe('components/Row.vue')
    expect([live.held.value, live.isFromLink.value]).toEqual([false, false])
    // That name has the cursor and the history
    expect(version()).toBe(before)
    expect(window.location.hash).toBe('#code=mine')
})

it('brings back own code after a link', async () => {
    const { project, live, edit, openLink } = open()
    edit(own)
    await openLink('theirs')
    expect(project.files.value).toEqual({ 'App.vue': 'theirs' })
    expect([live.held.value, live.isFromLink.value]).toEqual([true, true])

    const [message, undo] = offerUndo.mock.calls[0]
    expect(message).toBe('The code of the link has replaced your code.')
    undo()
    await flushPromises()
    expect(project.files.value).toEqual(own)
    expect([live.held.value, live.isFromLink.value]).toEqual([false, false])
    expect(window.location.hash).toBe('#code=mine')
})

it('brings back the code of a link with its mark, and does not run it', async () => {
    const { project, live, openExample, openLink } = open()
    await openLink('theirs')
    void live.run()
    expect(live.held.value).toBe(false)
    openExample('Empty')
    expect(live.isFromLink.value).toBe(false)

    const [message, undo] = offerUndo.mock.calls[0]
    expect(message).toBe('“Empty” has replaced the code of a link.')
    undo()
    await flushPromises()
    expect(project.files.value).toEqual({ 'App.vue': 'theirs' })
    expect([live.held.value, live.isFromLink.value]).toEqual([true, true])
    expect(window.location.hash).toBe('#code=theirs')
})

it('offers nothing when no code is lost', async () => {
    window.history.replaceState(null, '', '#code=theirs')
    const { openExample, openLink } = open()
    await flushPromises()
    await openLink('theirs')
    expect(offerUndo).not.toHaveBeenCalled()
    openExample('Empty')
    offerUndo.mockClear()
    openExample('Sign-up form')
    openExample('Hello')
    expect(offerUndo).not.toHaveBeenCalled()
})

it('runs an example at once and says where it is from', async () => {
    handOverExample('mine', 'the example “Sizes” from the page “Button”')
    const { wrapper, project, live } = open()
    await flushPromises()
    expect(project.files.value).toEqual({ 'App.vue': 'mine' })
    expect(live.held.value).toBe(false)
    expect(wrapper.get('[role=status]').text()).toBe(
        'This is the example “Sizes” from the page “Button”.',
    )
    // Only once: a reload shows what is in the address
    expect(open().project.files.value).not.toEqual({ 'App.vue': 'mine' })
})

it('keeps the code in the address after a link to this page', async () => {
    Object.assign(route, { fullPath: '/playground#code=theirs', hash: '#code=theirs' })
    window.history.replaceState(null, '', '#code=theirs')
    const { project, live } = open()
    await flushPromises()
    window.history.replaceState(null, '', '/playground')
    Object.assign(route, { fullPath: '/playground', hash: '' })
    await flushPromises()
    expect(window.location.hash).toBe('#code=theirs')
    expect(project.files.value).toEqual({ 'App.vue': 'theirs' })
    // Still waits for the reader
    expect(live.held.value).toBe(true)
})
