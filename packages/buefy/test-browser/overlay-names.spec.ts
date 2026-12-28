import axe from 'axe-core'
import { page } from 'vitest/browser'
import { describe, expect, it, onTestFinished } from 'vitest'

import { DialogProgrammatic, SnackbarProgrammatic } from '../src'
import { mount } from './mount'
import './no-animations.css'

/* The browser computes the names here, which is what screen readers announce. */

const findNameProblems = async () => {
    const { violations } = await axe.run(document.body, { runOnly: ['aria-dialog-name'] })
    return violations.flatMap(({ nodes }) => nodes.map(({ html }) => html))
}

describe('a dialog', () => {
    it.each([
        ['title="Delete file" message="It is gone then."', 'Delete file'],
        ['message="Delete the <b>file</b>?"', 'Delete the file?'],
    ])('with %s has a name', async (attributes, name) => {
        mount(`<b-dialog model-value aria-role="alertdialog" ${attributes} />`)
        await expect.element(page.getByRole('alertdialog', { name, exact: true })).toBeVisible()
        expect(await findNameProblems()).toEqual([])
    })

    it('has a name when code opens it', async () => {
        const dialog = new DialogProgrammatic().alert({
            title: 'Saved',
            message: 'All of it.',
            ariaRole: 'dialog',
        })
        onTestFinished(() => (dialog as { close: () => void }).close())
        await expect.element(page.getByRole('dialog', { name: 'Saved', exact: true })).toBeVisible()
    })

    it.each([
        [1200, 'Delete “The Progressive Web App Pitch of 2015”?'],
        [390, 'Delete “The Progressive Web App Pitch of 2015”?'],
        [390, 'the_progressive_web_app_pitch_of_2015_final_version_2.pdf'],
    ])('%i pixels wide shows all of the title "%s"', async (width, title) => {
        await page.viewport(width, 800)
        onTestFinished(() => page.viewport(1200, 800))
        mount(`<b-dialog model-value title="${title}" message="Gone." />`)
        await expect.element(page.getByText(title)).toBeVisible()
        // it grows while it opens
        await expect.poll(() => document.querySelector('[class*="-enter-"]')).toBeNull()
        const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect()
        const text = document.createRange()
        text.selectNodeContents(document.querySelector('.modal-card-title')!)
        const card = box('.modal-card')
        expect(text.getBoundingClientRect().right).toBeLessThanOrEqual(card.right)
        expect(card.right).toBeLessThanOrEqual(width)
        expect(box('.modal-card-title').height).toBeGreaterThan(30)
    })

    it('keeps a short title on one line', async () => {
        mount(`<b-dialog model-value title="Delete the file?" message="Gone." />`)
        await expect.element(page.getByText('Delete the file?')).toBeVisible()
        expect(document.querySelector('.modal-card-title')!.clientHeight).toBeLessThan(30)
    })
})

describe('a snackbar with a button', () => {
    it('is named by its message', async () => {
        mount('<b-snackbar message="File <b>deleted</b>" action-text="Undo" indefinite />')
        await expect
            .element(page.getByRole('alertdialog', { name: 'File deleted', exact: true }))
            .toBeVisible()
        expect(await findNameProblems()).toEqual([])
    })

    it('is named by all of its text if the message is not a string', async () => {
        const snackbar = new SnackbarProgrammatic().open({
            message: ['File deleted'],
            actionText: 'Undo',
            indefinite: true,
        })
        onTestFinished(() => snackbar.close())
        await expect.element(page.getByRole('alertdialog', { name: 'File deleted' })).toBeVisible()
        expect(await findNameProblems()).toEqual([])
    })
})
