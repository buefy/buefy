import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, reactive } from 'vue'
import { DialogProgrammatic } from '@components/dialog'

interface OpenedDialog {
    $: { isUnmounted: boolean }
    close: () => void
}

function footerButtons() {
    return Array.from(document.querySelectorAll<HTMLButtonElement>('.modal-card-foot button'))
}

function lastButton() {
    const buttons = footerButtons()
    return buttons[buttons.length - 1]
}

async function settle() {
    await nextTick()
    // Dialog.close() removes its element after a 150 ms transition timeout
    vi.advanceTimersByTime(300)
    await nextTick()
}

describe('DialogProgrammatic', () => {
    const dialogs = new DialogProgrammatic()
    let keyupAdded: number
    let keyupRemoved: number

    beforeEach(() => {
        vi.useFakeTimers()
        keyupAdded = 0
        keyupRemoved = 0
        const add = document.addEventListener.bind(document)
        const remove = document.removeEventListener.bind(document)
        vi.spyOn(document, 'addEventListener').mockImplementation((type, ...rest) => {
            if (type === 'keyup') keyupAdded++
            return add(type, ...rest)
        })
        vi.spyOn(document, 'removeEventListener').mockImplementation((type, ...rest) => {
            if (type === 'keyup') keyupRemoved++
            return remove(type, ...rest)
        })
    })

    afterEach(() => {
        vi.restoreAllMocks()
        vi.useRealTimers()
        document.body.innerHTML = ''
    })

    // #4246: the props were documented but ignored at one point
    it('opens and closes with a modelValue in the parameters too', async () => {
        const params = reactive({ message: 'Hi', modelValue: false })
        dialogs.confirm(params)
        await settle()
        expect(footerButtons()).toHaveLength(2)
        params.modelValue = true
        await settle()
        expect(footerButtons()).toHaveLength(2)
        lastButton().click()
        await settle()
        expect(footerButtons()).toHaveLength(0)
    })

    it('applies customClass and customContentClass', async () => {
        const dialog = dialogs.confirm({
            message: 'Sure?',
            customClass: 'my-dialog',
            customContentClass: 'my-content',
        }) as unknown as OpenedDialog
        await nextTick()

        expect(document.querySelector('.dialog.modal.my-dialog')).not.toBeNull()
        expect(document.querySelector('.modal-card.animation-content.my-content')).not.toBeNull()
        dialog.close()
        await settle()
    })

    it.each([
        { form: 'an array', customContentClass: ['first', { second: true, third: false }] },
        { form: 'an object', customContentClass: { first: true, second: true, third: false } },
    ])('accepts $form as customContentClass', async ({ customContentClass }) => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
        const dialog = dialogs.confirm({
            message: 'Sure?',
            customContentClass,
        }) as unknown as OpenedDialog
        await nextTick()

        const { classList } = document.querySelector('.modal-card')!
        expect([...classList]).toEqual(['modal-card', 'animation-content', 'first', 'second'])
        expect(warn).not.toHaveBeenCalled()
        dialog.close()
        await settle()
    })

    // Regression for #4398: only the cancel path used to unmount the dialog's app,
    // leaving it (and its document keyup listener) alive after confirm/OK/close()
    it.each([
        {
            name: 'confirm button',
            open: () => dialogs.confirm({ message: 'Sure?' }),
            act: () => lastButton().click(),
        },
        {
            name: 'alert OK button',
            open: () => dialogs.alert('Hello'),
            act: () => lastButton().click(),
        },
        {
            name: 'close()',
            open: () => dialogs.confirm({ message: 'Sure?' }),
            act: (dialog: OpenedDialog) => dialog.close(),
        },
        {
            name: 'cancel button',
            open: () => dialogs.confirm({ message: 'Sure?' }),
            act: () => footerButtons()[0].click(),
        },
    ])('unmounts the dialog app after $name', async ({ open, act }) => {
        const opened: OpenedDialog[] = []
        for (let i = 0; i < 3; i++) {
            const dialog = open() as unknown as OpenedDialog
            await nextTick()
            act(dialog)
            await settle()
            opened.push(dialog)
        }

        expect(opened.every((dialog) => dialog.$.isUnmounted)).toBe(true)
        expect(keyupAdded).toBeGreaterThan(0)
        expect(keyupRemoved).toBe(keyupAdded)
        expect(document.querySelectorAll('.dialog').length).toBe(0)
    })

    // The dialog now stays in the DOM during its 150 ms leave transition, so a
    // double click must not fire the callbacks twice
    it.each([
        { name: 'cancel', index: () => 0, prop: 'onCancel' },
        { name: 'confirm', index: () => footerButtons().length - 1, prop: 'onConfirm' },
    ])('calls $prop once when $name is clicked twice while closing', async ({ index, prop }) => {
        const callback = vi.fn()
        dialogs.confirm({ message: 'Sure?', [prop]: callback })
        await nextTick()

        const button = footerButtons()[index()]
        button.click()
        await nextTick()
        button.click()
        await settle()

        expect(callback).toHaveBeenCalledTimes(1)
    })

    // A leave transition longer than 150 ms (e.g. slide-next) used to be cut short
    // by the unmount, so after-leave never reached the caller
    it.each(['onAfterLeave', 'onAfter-leave'])(
        'unmounts after a longer leave transition and calls %s',
        async (prop) => {
            const getComputedStyle = window.getComputedStyle.bind(window)
            vi.spyOn(window, 'getComputedStyle').mockImplementation((el) => {
                const style = getComputedStyle(el)
                if (!(el as Element).classList?.contains('dialog')) return style
                return Object.assign(Object.create(style), {
                    transitionDelay: '0s',
                    transitionDuration: '0.25s',
                    animationDelay: '0s',
                    animationDuration: '0s',
                })
            })
            const afterLeave = vi.fn()
            const dialog = dialogs.confirm({
                message: 'Sure?',
                animation: 'slide-next',
                [prop]: afterLeave,
            }) as unknown as OpenedDialog
            await nextTick()
            vi.advanceTimersByTime(300) // let the enter transition finish
            await nextTick()

            dialog.close()
            await nextTick()
            vi.advanceTimersByTime(200)
            await nextTick()
            expect(dialog.$.isUnmounted).toBe(false)

            vi.advanceTimersByTime(100)
            await nextTick()
            expect(afterLeave).toHaveBeenCalledTimes(1)
            expect(dialog.$.isUnmounted).toBe(true)
        },
    )

    it('unmounts a dialog closed right after opening', async () => {
        const dialog = dialogs.alert('Hello') as unknown as OpenedDialog
        dialog.close()
        await settle()

        expect(dialog.$.isUnmounted).toBe(true)
        expect(document.querySelectorAll('.dialog').length).toBe(0)
    })
})
