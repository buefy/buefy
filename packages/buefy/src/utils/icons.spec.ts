import { describe, expect, it } from 'vitest'

import config from './config'
import { getIconPack } from './icons'

const own = { iconPrefix: 'own-', sizes: { default: 'own-1x' } }

describe('getIconPack', () => {
    it('has the built-in packs', () => {
        expect(getIconPack(config, 'mdi')).toMatchObject({ iconPrefix: 'mdi-' })
        for (const name of ['fa', 'fas', 'far', 'fad', 'fab', 'fal', 'fa-solid', 'fa-brands']) {
            expect(getIconPack(config, name)).toMatchObject({
                iconPrefix: 'fa-',
                sizes: { 'is-large': 'fa-2x' },
            })
        }
        expect(getIconPack(config, 'own')).toBeUndefined()
    })

    it('leaves out the prefix for an icon component', () => {
        const options = { ...config, defaultIconComponent: 'fa-icon' }
        expect(getIconPack(options, 'fas')).toMatchObject({
            iconPrefix: '',
            sizes: { 'is-large': '2x' },
        })
        // not kept for another app
        expect(getIconPack(config, 'fas')).toMatchObject({ iconPrefix: 'fa-' })
    })

    it('adds the packs of an app, and only there', () => {
        const options = { ...config, customIconPacks: { own } }
        expect(getIconPack(options, 'own')).toEqual(own)
        expect(getIconPack(options, 'mdi')).toMatchObject({ iconPrefix: 'mdi-' })
        expect(getIconPack(config, 'own')).toBeUndefined()
    })

    it('merges a changed pack, and does not change the built-in one', () => {
        const before = structuredClone(getIconPack(config, 'fas'))
        const custom = { sizes: { 'is-large': 'big' }, internalIcons: { alert: 'bell' } }
        const options = { ...config, customIconPacks: { fas: custom } }
        expect(getIconPack(options, 'fas')).toEqual({
            iconPrefix: 'fa-',
            sizes: { ...before!.sizes, 'is-large': 'big' },
            internalIcons: expect.objectContaining({ alert: 'bell', loading: 'spinner' }),
        })
        expect(getIconPack(config, 'fas')).toEqual(before)
    })

    it('sees a change that an app makes later', () => {
        const options = { ...config, customIconPacks: { own: { ...own } } }
        getIconPack(options, 'own')
        options.customIconPacks.own.iconPrefix = 'new-'
        expect(getIconPack(options, 'own')).toMatchObject({ iconPrefix: 'new-' })
    })
})
