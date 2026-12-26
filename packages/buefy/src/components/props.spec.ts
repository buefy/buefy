import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, expectTypeOf, it } from 'vitest'

import * as components from './index'
import type { BButtonProps, BSkeletonProps, BTreeProps } from './props'
import type { TreeNodeData } from './tree'

describe('props types', () => {
    it('exist for every component', () => {
        const names = Object.keys(components).filter((name) => /^B[A-Z]/.test(name))
        expect(names.length).toBeGreaterThan(50)
        const source = readFileSync(join(import.meta.dirname, 'props.ts'), 'utf8')
        const missing = names.filter((name) => !source.includes(`export type ${name}Props =`))
        expect(missing).toEqual([])
    })

    // Checked by `npm run type-check`
    it('describe the props and events of a component', () => {
        expectTypeOf<BTreeProps['data']>().toEqualTypeOf<TreeNodeData[]>()
        expectTypeOf<BTreeProps['lazy']>().toEqualTypeOf<boolean | undefined>()
        expectTypeOf<BTreeProps>().toHaveProperty('onNode-click')
        expectTypeOf<BSkeletonProps['count']>().toEqualTypeOf<number | undefined>()

        // @ts-expect-error `data` is required
        const tree: BTreeProps = {}
        // @ts-expect-error not a prop
        const button: BButtonProps = { lable: 'Save' }
        expect([tree, button]).toBeDefined()
    })
})
