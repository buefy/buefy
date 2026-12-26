import { expect, it } from 'vitest'

import { createId } from './createId'

it('creates ids that the page does not use yet', () => {
    const number = Number(createId('b-test').replace('b-test-', ''))
    const taken = document.createElement('div')
    taken.id = `b-test-${number + 1}`
    document.body.append(taken)
    expect(createId('b-test')).toBe(`b-test-${number + 2}`)
    taken.remove()
})
