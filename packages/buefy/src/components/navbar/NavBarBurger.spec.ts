import { beforeEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import BNavbar from '@components/navbar/Navbar.vue'
import BNavbarBurger from '@components/navbar/NavbarBurger.vue'

import { part, stateClass } from '../../../test-adapters/parts'

/** Only a navbar has one. */
const mountBurger = (props = {}) => mount(BNavbar, { props }).getComponent(BNavbarBurger)

describe('BNavbarBurger', () => {
    let wrapper: ReturnType<typeof mountBurger>
    beforeEach(() => {
        wrapper = mountBurger()
    })

    it('is called', () => {
        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('NavbarBurger')
    })

    it('render correctly', () => {
        expect(wrapper.html()).toMatchSnapshot()
    })

    it('should be an anchor tag', () => {
        expect(wrapper.element.matches(`a${part('navbar.burger')}`)).toBe(true)
    })

    it('should have the is-active class when the prop isOpened is true', () => {
        const burgerWrapper = mountBurger({ modelValue: true })
        expect(burgerWrapper.classes(stateClass('navbar.burger', 'open'))).toBe(true)
    })
})
