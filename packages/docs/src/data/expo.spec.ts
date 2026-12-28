// @vitest-environment node
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

import expo, { expoImage } from './expo'

const folder = path.resolve(__dirname, '../assets/expo')

describe('expo images', () => {
    it.each(expo.map((item) => [item.title, item] as const))('%s has an image', (_, item) => {
        expect(expoImage(item)).toContain(item.img)
    })

    it('has no image that no project uses', () => {
        expect(fs.readdirSync(folder).sort()).toEqual(expo.map(({ img }) => img).sort())
    })

    it('has no image that slows the page down', () => {
        const large = fs
            .readdirSync(folder)
            .filter((file) => fs.statSync(path.join(folder, file)).size > 100_000)
        expect(large).toEqual([])
    })
})
