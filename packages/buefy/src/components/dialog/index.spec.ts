import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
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
})
