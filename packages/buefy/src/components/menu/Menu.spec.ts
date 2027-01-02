import { beforeEach, describe, expect, it } from 'vitest'
import { mount, shallowMount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import BMenu from '@components/menu/Menu.vue'
import BMenuItem from '@components/menu/MenuItem.vue'
import BMenuList from '@components/menu/MenuList.vue'
import { part } from '../../../test-adapters/parts'

let wrapper: VueWrapper<InstanceType<typeof BMenu>>

describe('BMenu', () => {
    beforeEach(() => {
        wrapper = shallowMount(BMenu)
    })

    it('is called', () => {
        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('BMenu')
    })

    it('render correctly', () => {
        expect(wrapper.html()).toMatchSnapshot()
    })

    describe('active item', () => {
        const mountMenu = (props = {}) => {
            const menu = mount({
                components: { BMenu, BMenuItem, BMenuList },
                data: () => ({ props, a1: false }),
                template: `
                    <b-menu v-bind="props">
                        <b-menu-list>
                            <b-menu-item label="A" expanded>
                                <b-menu-item label="A1" v-model="a1" />
                                <b-menu-item label="A2" />
                            </b-menu-item>
                            <b-menu-item label="B">
                                <b-menu-item label="B1" expanded>
                                    <b-menu-item label="B11" />
                                </b-menu-item>
                            </b-menu-item>
                            <b-menu-item label="C" />
                        </b-menu-list>
                    </b-menu>`,
            })
            const labels = (state: 'selected' | 'open') =>
                menu.findAll(part('menu.link', state)).map((a) => a.text())
            const click = (label: string) =>
                menu
                    .findAll('a')
                    .find((a) => a.text() === label)!
                    .trigger('click')
            return { menu, labels, click }
        }

        it.each([true, false])(
            'is the clicked one, also in another submenu (accordion: %s)',
            async (accordion) => {
                const { menu, labels, click } = mountMenu({ accordion })

                await click('A1')
                expect(labels('selected')).toEqual(['A1'])
                expect(menu.vm.a1).toBe(true)

                await click('B11')
                expect(labels('selected')).toEqual(['B11'])
                expect(menu.vm.a1).toBe(false)

                await click('C')
                await click('A2')
                expect(labels('selected')).toEqual(['A2'])
            },
        )

        it('keeps the items that contain it', async () => {
            const { labels, click } = mountMenu()

            await click('B')
            await click('B11')

            expect(labels('selected')).toEqual(['B', 'B11'])
        })

        it('does not expand or collapse other submenus', async () => {
            const { labels, click } = mountMenu({ accordion: false })
            const expanded = labels('open')

            await click('B11')

            expect(labels('open')).toEqual([...expanded, 'B11'])
        })

        it('does not change without activable', async () => {
            const { menu, labels, click } = mountMenu({ activable: false })
            await menu.setData({ a1: true })

            await click('B11')

            expect(labels('selected')).toEqual(['A1'])
        })
    })
})
