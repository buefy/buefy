import { defineComponent, h as createElement, Transition, vShow, withDirectives } from 'vue'
import type { PropType } from 'vue'

import type { VueClassAttribute } from './config'
import { buefyClass } from './cssAdapter'
import InjectedChildMixin, { Sorted } from './InjectedChildMixin'
import {
    activeOnServer,
    closeOnServer,
    readActiveFromHtml,
    registerOnServer,
    wasActiveInHtml,
} from './tabbedServer'
import type { TabbedChild, TabbedParent } from './TabbedTypes'

export type TransitionName = 'slide-next' | 'slide-prev' | 'slide-up' | 'slide-down'

export default <Parent extends TabbedParent = TabbedParent>(parentCmp: string) =>
    defineComponent({
        mixins: [InjectedChildMixin<typeof Sorted, Parent>(parentCmp, Sorted)],
        props: {
            label: String,
            icon: String,
            iconPack: String,
            visible: {
                type: Boolean,
                default: true,
            },
            headerClass: {
                type: [String, Array, Object] as PropType<VueClassAttribute>,
                default: null,
            },
        },
        data() {
            return {
                transitionName: null as TransitionName | null,
                elementClass: 'item' as string,
                elementRole: null as string | null,
                isMounted: false,
            }
        },
        computed: {
            isActive(): boolean {
                const onServer = activeOnServer(this.parent)
                return (onServer === undefined ? this.parent.activeItem : onServer) === this
            },
            /*
             * Prefix of the ids. Without a `value` it comes from Vue's `uid`, which
             * differs between the server and the browser. So it's left out until the
             * item is mounted, or hydration would find different ids (#4502).
             */
            idPrefix(): string | number | undefined {
                return this.value != null || this.isMounted ? this.uniqueValue : undefined
            },
        },
        methods: {
            buefyClass,
            /*
             * Activate element, alter animation name based on the index.
             */
            activate(oldIndex: number) {
                this.transitionName =
                    this.index < oldIndex
                        ? this.parent.vertical
                            ? 'slide-down'
                            : 'slide-next'
                        : this.parent.vertical
                          ? 'slide-up'
                          : 'slide-prev'
            },

            /*
             * Deactivate element, alter animation name based on the index.
             */
            deactivate(newIndex: number) {
                this.transitionName =
                    newIndex < this.index
                        ? this.parent.vertical
                            ? 'slide-down'
                            : 'slide-next'
                        : this.parent.vertical
                          ? 'slide-up'
                          : 'slide-prev'
            },
        },
        created() {
            readActiveFromHtml(this)
            registerOnServer(this.parent, this as unknown as TabbedChild)
        },
        serverPrefetch() {
            closeOnServer(this.parent)
        },
        mounted() {
            this.isMounted = true
        },
        render() {
            const inHtml = wasActiveInHtml(this)
            // hydration has to find what the server rendered, see readActiveFromHtml()
            const isActive = inHtml !== undefined && !this.isMounted ? inHtml : this.isActive
            const hasId = this.idPrefix !== undefined
            // if destroy apply v-if
            if (this.parent.destroyOnHide) {
                if (!isActive || !this.visible) {
                    return
                }
            }
            const vnode = withDirectives(
                createElement(
                    'div',
                    {
                        // NOTE: possible regression of #3272
                        // https://github.com/buefy/buefy/issues/3272
                        class: this.buefyClass(
                            parentCmp === 'tab' ? 'tabs.panel' : 'steps.panel',
                            this.elementClass,
                        ),
                        role: this.elementRole,
                        id: hasId ? `${this.idPrefix}-content` : undefined,
                        'aria-labelledby':
                            hasId && this.elementRole ? `${this.idPrefix}-label` : null,
                        tabindex: isActive ? 0 : -1,
                    },
                    this.$slots,
                ),
                [[vShow, isActive && this.visible]],
            )
            // check animated prop
            if (this.parent.animated) {
                return createElement(
                    Transition,
                    {
                        name: (this.parent.animation || this.transitionName) ?? undefined,
                        appear: this.parent.animateInitially === true || undefined,
                        onBeforeEnter: () => {
                            this.parent.isTransitioning = true
                        },
                        onAfterEnter: () => {
                            this.parent.isTransitioning = false
                        },
                    },
                    { default: () => vnode },
                )
            }
            return vnode
        },
    })
