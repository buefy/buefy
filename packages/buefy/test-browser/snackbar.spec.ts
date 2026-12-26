import { page, userEvent } from 'vitest/browser'
import { expect, it, vi } from 'vitest'

import { SnackbarProgrammatic } from '../src'
import { mount } from './mount'

// #4722
it('closes a paused snackbar with a click on Cancel, and only once', async () => {
    mount('<p style="margin-top: 300px">Elsewhere</p>')
    const onClose = vi.fn()
    new SnackbarProgrammatic().open({
        message: 'Text',
        cancelText: 'Cancel',
        pauseOnHover: true,
        duration: 60000,
        onClose,
    })
    const cancel = page.getByRole('button', { name: 'Cancel' })

    // the mouse stays over the snackbar
    await userEvent.dblClick(cancel)

    await expect.element(cancel).not.toBeInTheDocument()
    expect(onClose).toHaveBeenCalledTimes(1)
    await page.getByText('Elsewhere').hover()
    expect(onClose).toHaveBeenCalledTimes(1)
})
