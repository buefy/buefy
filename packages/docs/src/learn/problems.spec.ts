import { expect, it } from 'vitest'

import { explain, findTag } from './problems'

it('tells an end tag too many from one that is missing', () => {
    expect(explain('Invalid end tag.')).toMatch(/no start tag/)
    expect(explain('Element is missing end tag.')).toMatch(/not closed/)
})

it('explains an expression that is not valid', () => {
    expect(explain('Error parsing JavaScript expression: Unexpected token')).toMatch(/quote/)
})

it('finds the first use of a tag in the template', () => {
    const source =
        '<script setup>\n// <b-buton>\n</script>\n<template>\n<!-- <b-buton>\n-->\n<b-buton-x />\n<b-buton\n/><b-buton />\n</template>'
    expect(findTag(source, 'b-buton')).toBe(8)
    expect(findTag(source, 'b-but')).toBeUndefined()
})

it('is quick with many comments that have no end', () => {
    const start = performance.now()
    findTag(`<template>${'<!--'.repeat(50_000)}`, 'b-buton')
    expect(performance.now() - start).toBeLessThan(500)
})

it('is quick with a long message', () => {
    // Took seconds when the time grew with the square of the length
    const start = performance.now()
    explain('property '.repeat(100_000))
    expect(performance.now() - start).toBeLessThan(500)
})
