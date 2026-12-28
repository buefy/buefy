import { afterEach, describe, expect, it } from 'vitest'

import { getMenuLabel } from './menuLabel'

describe('getMenuLabel', () => {
    afterEach(() => {
        document.body.innerHTML = ''
    })

    it('takes over aria-labelledby', () => {
        document.body.innerHTML = '<input class="x" aria-labelledby="a" aria-label="B">'
        expect(getMenuLabel(document.querySelector<HTMLElement>('.x'))).toEqual({
            'aria-labelledby': 'a',
        })
    })

    it.each([
        ['an aria-label', '<button class="x" aria-label="Name">Text</button>'],
        ['a label', '<label for="x">Name</label><input class="x" id="x" placeholder="Pick">'],
        [
            'the label of a button',
            '<label for="x">Name</label><button class="x" id="x">#f00</button>',
        ],
        ['the text of a button', '<button class="x" title="Title"> <i></i> Name </button>'],
        ['the text of any trigger', '<div class="x"><span>Name</span></div>'],
        ['the title of a button with an icon', '<button class="x" title="Name"><i></i></button>'],
        ['the placeholder', '<input class="x" placeholder="Name" value="1/1/2026">'],
    ])('uses %s', (_, html) => {
        document.body.innerHTML = html
        expect(getMenuLabel(document.querySelector<HTMLElement>('.x'))).toEqual({
            'aria-label': 'Name',
        })
    })

    it.each([
        ['a control without a label', '<textarea class="x">Text</textarea>'],
        ['no control', ''],
        ['a label that contains the menu too', '<label>Name<input class="x"></label>'],
    ])('is empty for %s', (_, html) => {
        document.body.innerHTML = html
        expect(getMenuLabel(document.querySelector<HTMLElement>('.x'))).toEqual({})
    })
})
