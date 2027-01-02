import {
    createCommentVNode,
    createStaticVNode,
    createTextVNode,
    defineComponent,
    Fragment,
    h as createElement,
    markRaw,
} from 'vue'
import type { VNode } from 'vue'

import { isSSR } from './ssr'
import { closeOnServer, openOnServer } from './tabbedServer'
import type { TabbedChild } from './TabbedTypes'

const isComment = (node: Node | null, data: string) =>
    node?.nodeType === Node.COMMENT_NODE && (node as Comment).data === data

/**
 * Vnodes for the nodes after `start`, up to the end of its fragment. Vue marks fragments
 * with the comments `[` and `]`.
 */
function adoptFragment(start: Node): { children: VNode[]; end: Node | null } {
    const children: VNode[] = []
    let node: Node | null = start.nextSibling
    while (node && !isComment(node, ']')) {
        if (isComment(node, '[')) {
            const inner = adoptFragment(node)
            children.push(createElement(Fragment, inner.children))
            node = inner.end
        } else if (node.nodeType === Node.ELEMENT_NODE) {
            // without content, Vue takes over the element as it is
            children.push(createStaticVNode('', 1))
        } else if (node.nodeType === Node.COMMENT_NODE) {
            children.push(createCommentVNode((node as Comment).data))
        } else {
            children.push(createTextVNode((node as Text).data))
        }
        node = node?.nextSibling ?? null
    }
    return { children, end: node }
}

/**
 * Without a `value`, ids come from Vue's `uid`, which differs between the server and the
 * browser. The content has no id on a server then, so its button must not refer to it.
 *
 * It's a prop of the slot, because a method of BTabs would be part of the published types.
 */
const itemId = (item: TabbedChild, suffix: 'label' | 'content') =>
    isSSR && item.value == null ? undefined : `${item.uniqueValue}-${suffix}`

/** Where `el` is inside `root`, as the index at each level. */
function pathTo(el: Element, root: Element) {
    const path: number[] = []
    for (let node = el; node !== root; node = node.parentElement!) {
        path.unshift(Array.prototype.indexOf.call(node.parentElement!.children, node))
    }
    return path
}

type Parent = {
    $el: Element
    childItems: { $el: Node | null }[]
    activeItem?: unknown
}

/**
 * The content that the server showed, if its item hasn't been hydrated.
 *
 * @remarks
 * A server has an async component at once if another request loaded it before, but the
 * browser may still have to load it. With a CSS adapter, only the names with `b-` are there.
 */
function findUnclaimedContent({ $el, childItems }: Parent) {
    return Array.from(
        $el.querySelectorAll<HTMLElement>(
            'section .tab-item, section .step-item, section .b-tab-item, section .b-step-item',
        ),
    ).find(
        (el) =>
            el.style.display !== 'none' &&
            !el.hidden &&
            // not of tabs inside these
            el.closest('.b-tabs, .b-steps') === $el &&
            !childItems.some((item) => item.$el === el),
    )
}

/**
 * Renders its slot, for the parts of Tabs and Steps that come before the items in the HTML
 * but depend on them.
 *
 * A server renders everything once, so there it waits until the items are created. Vue
 * can't wait like that while hydrating: it goes through the HTML in order, and the items
 * come later. So this keeps what the server rendered until the items are mounted, and then
 * replaces it. That happens before the browser paints.
 *
 * The template of the parent must not read `items` or `activeItem` outside of this. While
 * rendering on a server, Vue 3.2.47 to 3.4 keep the first value of a computed property that
 * was read before the items were there.
 */
export default defineComponent({
    name: 'BTabbedButtons',
    // vue/compat would treat render() as one of Vue 2
    compatConfig: { MODE: 3 },
    props: {
        // A new object each time the parent renders. Vue would skip this component when only
        // the `header` slot of an item has changed
        update: Object,
    },
    data() {
        return {
            fromServer: null as VNode | null,
            focused: null as number[] | null,
            wasAdopted: false,
            unclaimed: null as HTMLElement | null,
        }
    },
    methods: {
        /**
         * Without this, the page shows two contents when the parent has activated another
         * item. It uses `hidden`, because Vue would report other changes as a mismatch when
         * it hydrates the item.
         */
        hideUnclaimedContent() {
            const parent = this.$.parent?.proxy as unknown as Parent
            if (this.wasAdopted) {
                // only now, as the parent and the items are mounted after this component
                this.wasAdopted = false
                this.unclaimed = findUnclaimedContent(parent) ?? null
            }
            const el = this.unclaimed
            if (!el) return
            const isClaimed = !el.isConnected || parent.childItems.some((item) => item.$el === el)
            el.hidden = !isClaimed && !!parent.activeItem
            if (isClaimed) this.unclaimed = null
        },
    },
    created() {
        // this comes before the items in the templates, so none has been created yet
        openOnServer(this.$.parent?.proxy)
        const el = this.$.vnode.el as Node | null
        // without a parent it's left over from an earlier use of the same vnode
        if (el?.parentNode && isComment(el, '[')) {
            // the key makes Vue replace it as a whole, instead of comparing it to the slot
            this.fromServer = markRaw(
                createElement(Fragment, { key: 'server' }, adoptFragment(el).children),
            )
        }
    },
    serverPrefetch() {
        // not `$parent`, which is another object when the parent has `expose`
        closeOnServer(this.$.parent?.proxy)
    },
    mounted() {
        if (!this.fromServer) return
        const root = (this.$el as Node).parentElement
        // the document doesn't see what has the focus in a shadow DOM
        const focused = (this.$el.getRootNode() as Document | ShadowRoot).activeElement
        // a user of the keyboard can be here already when the page's JavaScript is slow
        if (root && focused && focused !== root && root.contains(focused)) {
            this.focused = pathTo(focused, root)
        }
        this.fromServer = null
        this.wasAdopted = true
    },
    updated() {
        this.hideUnclaimedContent()
        if (!this.focused) return
        const path = this.focused
        this.focused = null
        // focus somewhere else wasn't lost by the replacement
        if (document.activeElement !== document.body) return
        let el: Element | null | undefined = (this.$el as Node).parentElement
        for (const index of path) el = el?.children[index]
        ;(el as HTMLElement | null | undefined)?.focus?.({ preventScroll: true })
    },
    render() {
        return (
            this.fromServer ??
            createElement(Fragment, { key: 'browser' }, this.$slots.default?.({ itemId }) ?? [])
        )
    },
})
