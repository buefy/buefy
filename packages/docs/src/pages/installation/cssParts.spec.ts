import { describe, expect, it } from 'vitest'

import { partGroups, partNames } from './cssParts'

const components = partGroups.flatMap((group) => group.components)
const parts = components.flatMap((component) => component.parts)
const sets = components.flatMap((component) => component.states.map((row) => row.name))

describe('The parts on the CSS Adapters page', () => {
    // A component that is in no group would be left out of the page
    it('shows every part once', () => {
        const names = parts.map((part) => part.name)
        expect(names.sort()).toEqual([...partNames].sort())
    })

    it('has the states of every set that a part names', () => {
        const missing = parts.flatMap((part) => part.sets).filter((set) => !sets.includes(set))
        expect(missing).toEqual([])
    })
})
