<script lang="ts">
import {
    defineComponent,
    Fragment,
    markRaw,
    h as createElement,
    resolveComponent,
    resolveDirective,
    withDirectives,
} from 'vue'
import type { PropType, StyleValue, VNode } from 'vue'

import { getConfig } from '../../utils/appConfig'
import { buefyClass, getRootPartAttrs } from '../../utils/cssAdapter'
import { textsOf, navbarTexts } from '../../utils/texts'
import type { BuefyTexts } from '../../utils/texts'
import { isInside } from '../../utils/menuTriggers'
import { isEscapeTarget, trackOverlay } from '../../utils/openOverlays'
import NavbarBurger from './NavbarBurger.vue'
import clickOutside from '../../directives/clickOutside'
import type { VueClassAttribute } from '../../utils/config'

const FIXED_TOP_CLASS = 'is-fixed-top'
const BODY_FIXED_TOP_CLASS = 'has-navbar-fixed-top'
const BODY_SPACED_FIXED_TOP_CLASS = 'has-spaced-navbar-fixed-top'
const FIXED_BOTTOM_CLASS = 'is-fixed-bottom'
const BODY_FIXED_BOTTOM_CLASS = 'has-navbar-fixed-bottom'
const BODY_SPACED_FIXED_BOTTOM_CLASS = 'has-spaced-navbar-fixed-bottom'
const BODY_CENTERED_CLASS = 'has-navbar-centered'

/** What each navbar rendered for its burger. Not in `data()`, which is public. */
const burgers = new WeakMap<object, VNode>()

/** The elements of a fragment, which has no element of its own around them. */
function getElements({ el, anchor }: VNode): HTMLElement[] {
    const elements: HTMLElement[] = []
    for (let node = el as Node | null; node; node = node.nextSibling) {
        if (node.nodeType === Node.ELEMENT_NODE) elements.push(node as HTMLElement)
        if (node === anchor) break
    }
    return elements
}

const isFilled = (str?: StyleValue) => !!str

export default defineComponent({
    name: 'BNavbar',
    components: {
        NavbarBurger,
    },
    directives: {
        clickOutside,
    },
    props: {
        type: [String, Object] as PropType<VueClassAttribute>,
        transparent: {
            type: Boolean,
            default: false,
        },
        fixedTop: {
            type: Boolean,
            default: false,
        },
        fixedBottom: {
            type: Boolean,
            default: false,
        },
        modelValue: {
            type: Boolean,
            default: false,
        },
        centered: {
            type: Boolean,
            default: false,
        },
        wrapperClass: {
            type: [String, Array, Object] as PropType<StyleValue>,
        },
        closeOnClick: {
            type: Boolean,
            default: true,
        },
        mobileBurger: {
            type: Boolean,
            default: true,
        },
        spaced: Boolean,
        shadow: Boolean,
    },
    emits: {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        'update:modelValue': (_value: boolean) => true,
    },
    data() {
        return {
            internalIsActive: this.modelValue,
            _isNavBar: true, // Used internally by NavbarItem
            // The items on the page. NavbarItem fills it, and Escape only works with one
            _items: markRaw(new Set<object>()),
        }
    },
    computed: {
        buefyTexts(): BuefyTexts['navbar'] {
            return textsOf(getConfig(this.$.appContext), 'navbar', navbarTexts)
        },
        isOpened() {
            return this.internalIsActive
        },
        computedClasses() {
            return [
                this.type,
                {
                    [FIXED_TOP_CLASS]: this.fixedTop,
                    [FIXED_BOTTOM_CLASS]: this.fixedBottom,
                    [BODY_CENTERED_CLASS]: this.centered,
                    'is-spaced': this.spaced,
                    'has-shadow': this.shadow,
                    'is-transparent': this.transparent,
                },
            ]
        },
    },
    watch: {
        modelValue: {
            handler(active) {
                this.internalIsActive = active
            },
            immediate: true,
        },
        fixedTop(isSet) {
            // toggle body class only on update to handle multiple navbar
            this.setBodyFixedTopClass(isSet)
        },
        fixedBottom(isSet) {
            // toggle body class only on update to handle multiple navbar
            this.setBodyFixedBottomClass(isSet)
        },
        spaced() {
            // re-apply so the spaced body class follows the prop
            if (this.fixedTop) {
                this.setBodyFixedTopClass(false)
                this.setBodyFixedTopClass(true)
            }
            if (this.fixedBottom) {
                this.setBodyFixedBottomClass(false)
                this.setBodyFixedBottomClass(true)
            }
        },
    },
    methods: {
        buefyClass,
        toggleActive() {
            this.internalIsActive = !this.internalIsActive
            this.emitUpdateParentEvent()
        },
        closeMenu() {
            if (this.closeOnClick && this.internalIsActive) {
                this.internalIsActive = false
                this.emitUpdateParentEvent()
            }
        },
        /**
         * Folds the menu, unless this press of Escape is meant for an overlay. Each NavbarItem calls
         * it with the same event.
         */
        closeWithEscape(event: KeyboardEvent) {
            if (!this.isOpened || !isEscapeTarget(this, event)) return
            this.closeMenu()
            // the page still shows it as open until the next tick
            this.keepFocus()
        },
        /** Moves the focus to the burger if it is in the menu that folds with the next update. */
        async keepFocus() {
            const menu = this.$refs.menu as HTMLElement
            const root = menu.getRootNode() as Document | ShadowRoot
            const focused = root.activeElement
            if (!focused || !menu.contains(focused)) return

            await this.$nextTick()
            // on a wide screen, the menu stays visible
            if (menu.getClientRects().length > 0) return
            const { activeElement } = root
            const isMoved =
                activeElement && activeElement !== focused && activeElement !== document.body
            const burger = burgers.get(this.$)
            if (isMoved || !burger) return
            // a slot can have several controls, and some of them can be hidden
            for (const element of getElements(burger)) {
                const controls = element.querySelectorAll<HTMLElement>('*')
                for (const control of [element, ...controls]) {
                    control.focus?.()
                    if (root.activeElement === control) return
                }
            }
        },
        /**
         * Whether the menu is hidden while it is folded. On a wide screen it isn't, but only the
         * CSS knows how wide that is.
         */
        canFold() {
            const menu = this.$refs.menu as HTMLElement
            // without this class to try it with, the burger tells: it is only there to fold the menu
            if (!menu.classList.contains('is-active')) {
                const burger = burgers.get(this.$)
                return !!burger && getElements(burger).some((el) => el.getClientRects().length > 0)
            }
            menu.classList.remove('is-active')
            const isHidden = menu.getClientRects().length === 0
            menu.classList.add('is-active')
            return isHidden
        },
        emitUpdateParentEvent() {
            this.$emit('update:modelValue', this.internalIsActive)
        },
        setBodyClass(className: string) {
            if (typeof window !== 'undefined') {
                document.body.classList.add(className)
            }
        },
        removeBodyClass(className: string) {
            if (typeof window !== 'undefined') {
                document.body.classList.remove(className)
            }
        },
        checkIfFixedPropertiesAreColliding() {
            const areColliding = this.fixedTop && this.fixedBottom
            if (areColliding) {
                throw new Error(
                    'You should choose if the BNavbar is fixed bottom or fixed top, but not both',
                )
            }
        },
        genNavbar() {
            const navBarSlots = [this.genNavbarBrandNode(), this.genNavbarSlotsNode()]

            if (!isFilled(this.wrapperClass)) {
                return this.genNavbarSlots(navBarSlots)
            }

            // It wraps the slots into a div with the provided wrapperClass prop
            const navWrapper = createElement('div', { class: this.wrapperClass }, navBarSlots)

            return this.genNavbarSlots([navWrapper])
        },
        genNavbarSlots(slots: VNode[]) {
            const vnode = createElement(
                'nav',
                {
                    class: this.buefyClass('navbar', ['navbar', this.computedClasses]),
                    role: 'navigation',
                    'aria-label': this.buefyTexts.label,
                },
                slots,
            )
            return withDirectives(vnode, [[resolveDirective('click-outside'), this.closeMenu]])
        },
        genNavbarBrandNode() {
            // a fragment, to tell the burger from what else is in the brand
            const burger = createElement(Fragment, [this.genBurgerNode()])
            burgers.set(this.$, burger)
            const children = this.$slots.brand != null ? [this.$slots.brand(), burger] : [burger]
            return createElement(
                'div',
                { class: this.buefyClass('navbar.brand', 'navbar-brand') },
                children,
            )
        },
        genBurgerNode() {
            if (this.mobileBurger) {
                const defaultBurgerNode = createElement(resolveComponent('navbar-burger'), {
                    ...getRootPartAttrs(this, 'navbar.burger', undefined),
                    isOpened: this.isOpened,
                    onClick: this.toggleActive,
                    onKeydown: (event: KeyboardEvent) => {
                        // the page would scroll
                        if (event.key === ' ') event.preventDefault()
                    },
                    onKeyup: (event: KeyboardEvent) => {
                        if (event.keyCode !== 13 && event.key !== ' ') return
                        this.toggleActive()
                    },
                })

                const hasBurgerSlot = !!this.$slots.burger
                return hasBurgerSlot
                    ? this.$slots.burger!({
                          isOpened: this.isOpened,
                          toggleActive: this.toggleActive,
                      })
                    : defaultBurgerNode
            }
        },
        genNavbarSlotsNode() {
            return createElement(
                'div',
                {
                    ref: 'menu',
                    class: this.buefyClass('navbar.menu', [
                        'navbar-menu',
                        { 'is-active': this.isOpened },
                    ]),
                },
                [this.genMenuPosition('start'), this.genMenuPosition('end')],
            )
        },
        genMenuPosition(positionName: 'start' | 'end') {
            return createElement(
                'div',
                { class: this.buefyClass(`navbar.${positionName}`, `navbar-${positionName}`) },
                this.$slots[positionName] != null ? this.$slots[positionName]!() : [],
            )
        },
        setBodyFixedTopClass(isSet: boolean) {
            this.checkIfFixedPropertiesAreColliding()
            if (isSet) {
                // TODO Apply only one of the classes once PR is merged in Bulma:
                // https://github.com/jgthms/bulma/pull/2737
                this.setBodyClass(BODY_FIXED_TOP_CLASS)
                this.spaced && this.setBodyClass(BODY_SPACED_FIXED_TOP_CLASS)
            } else {
                this.removeBodyClass(BODY_FIXED_TOP_CLASS)
                this.removeBodyClass(BODY_SPACED_FIXED_TOP_CLASS)
            }
        },
        setBodyFixedBottomClass(isSet: boolean) {
            this.checkIfFixedPropertiesAreColliding()
            if (isSet) {
                // TODO Apply only one of the classes once PR is merged in Bulma:
                // https://github.com/jgthms/bulma/pull/2737
                this.setBodyClass(BODY_FIXED_BOTTOM_CLASS)
                this.spaced && this.setBodyClass(BODY_SPACED_FIXED_BOTTOM_CLASS)
            } else {
                this.removeBodyClass(BODY_FIXED_BOTTOM_CLASS)
                this.removeBodyClass(BODY_SPACED_FIXED_BOTTOM_CLASS)
            }
        },
    },
    created() {
        trackOverlay(
            this,
            () => this.isOpened,
            () => this.closeOnClick && this.$data._items.size > 0,
            {
                getElement: () => this.$refs.menu as Element | undefined,
                isPartOfPage: () => true,
                yieldsTo: ({ $el }) => !isInside($el, this.$el) || !this.canFold(),
            },
        )
    },
    beforeMount() {
        this.fixedTop && this.setBodyFixedTopClass(true)
        this.fixedBottom && this.setBodyFixedBottomClass(true)
    },
    beforeUnmount() {
        // remove both classes for each fixed side; a spaced navbar adds two (#4403).
        // Independent checks, so a navbar that ended up with both props set (which
        // throws in its watchers) still cleans up both sides.
        if (this.fixedTop) {
            this.removeBodyClass(BODY_FIXED_TOP_CLASS)
            this.removeBodyClass(BODY_SPACED_FIXED_TOP_CLASS)
        }
        if (this.fixedBottom) {
            this.removeBodyClass(BODY_FIXED_BOTTOM_CLASS)
            this.removeBodyClass(BODY_SPACED_FIXED_BOTTOM_CLASS)
        }
    },
    render() {
        return this.genNavbar()
    },
})
</script>
