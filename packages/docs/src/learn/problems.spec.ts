import { expect, it } from 'vitest'

import { explain } from './problems'

it('tells an end tag too many from one that is missing', () => {
    expect(explain('Invalid end tag.')).toMatch(/no start tag/)
    expect(explain('Element is missing end tag.')).toMatch(/not closed/)
})

it('explains an expression that is not valid', () => {
    expect(explain('Error parsing JavaScript expression: Unexpected token')).toMatch(/quote/)
})

it('is quick with a long message', () => {
    // Took seconds when the time grew with the square of the length
    const start = performance.now()
    explain('property '.repeat(100_000))
    expect(performance.now() - start).toBeLessThan(500)
})
