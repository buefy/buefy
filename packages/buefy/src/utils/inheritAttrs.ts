import type { ComponentPublicInstance } from 'vue'

interface Definition {
    extends?: Definition
    mixins?: Definition[]
    render?: unknown
    setup?: unknown
    ssrRender?: unknown
    template?: unknown
}

/** The definition whose template a component renders. `setup()` can return a render function. */
function findTemplateOwner(component: Definition): Definition | undefined {
    const { render, setup, ssrRender, template } = component
    if (render || setup || ssrRender || template) return component
    return getParents(component)
        .map(findTemplateOwner)
        .find((owner) => owner !== undefined)
}

/** What a component builds on. Vue takes an option from the first one that has it. */
const getParents = ({ extends: base, mixins = [] }: Definition) =>
    [...mixins].reverse().concat(base ?? [])

const results = new WeakMap<object, boolean>()

/**
 * Whether Buefy may take an attribute from the root of a component, to put it on an element inside.
 *
 * @remarks
 * Not if the component of an app extends one of ours with a template of its own. That template
 * doesn't know about it, and would lose all attributes. Also not if it has set `inheritAttrs`. A
 * component of Buefy has no base with a template, which tells it from one of an app. An app
 * component with a `setup()` counts as one with a template, because we can't tell.
 */
export function canMoveAttrs(vm: ComponentPublicInstance): boolean {
    if (vm.$options.inheritAttrs !== undefined) return false
    const type = vm.$.type as Definition
    let result = results.get(type)
    if (result === undefined) {
        const owner = findTemplateOwner(type)
        result = !!owner && !getParents(owner).some(findTemplateOwner)
        results.set(type, result)
    }
    return result
}

/**
 * Decides for one instance whether Vue puts the attributes on the root.
 *
 * @remarks
 * `inheritAttrs: false` as an option would also count for the components of apps that extend one of
 * ours with a template of their own, and those would lose their attributes. Vue has no public way
 * to decide it for each instance, so this sets what `renderComponentRoot()` and the server renderer
 * read from the internal instance.
 *
 * If a later Vue ignores it, the attributes are also on the root, which the tests of `id-on-input`
 * and `aria-label` notice.
 *
 * Call it before every render: in `created()`, because a server doesn't run `beforeMount()`, and
 * in `beforeUpdate()`.
 */
export function setInheritAttrs(vm: ComponentPublicInstance, value: boolean) {
    // Vue sets the option of an app again after `created()`
    if (vm.$options.inheritAttrs !== undefined) return
    ;(vm.$ as unknown as { inheritAttrs?: boolean }).inheritAttrs = value
}
