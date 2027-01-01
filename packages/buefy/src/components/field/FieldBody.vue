<script lang="ts">
import { Comment, Fragment, Text, defineComponent, h as createElement, resolveComponent } from 'vue'
import type { ComponentPublicInstance, VNode } from 'vue'

import { buefyClass } from '../../utils/cssAdapter'
import type { PartState } from '../../utils/cssAdapter'

export default defineComponent({
    name: 'BFieldBody',
    inject: {
        parent: {
            from: 'BField',
            default: null,
        },
    },
    props: {
        message: {
            type: [String, Array],
        },
        type: {
            type: [String, Object],
        },
    },
    computed: {
        bodyPartClass(): unknown {
            return this.buefyClass('field.body', 'field-body')
        },
    },
    methods: {
        buefyClass,
        /** For the `cssAdapter` option. */
        getPartState(): PartState<'field.body'> {
            return { horizontal: true }
        },
    },
    render() {
        let first = true
        // wraps the default slot (children) with `b-field`.
        // children may be given in a fragment and should be extracted.
        let children =
            typeof this.$slots.default === 'function' ? this.$slots.default() : this.$slots.default
        if (children != null && children.length === 1 && children[0].type === Fragment) {
            // is assuming VNode[] safe?
            children = children[0].children as VNode[]
        }
        return createElement(
            'div',
            { class: this.bodyPartClass },
            {
                default: () => {
                    return (
                        children != null &&
                        children.map((element) => {
                            // skip returns(?) and comments
                            if (element.type === Comment || element.type === Text) {
                                return element
                            }
                            let message
                            // the message, and the message slot of the
                            // horizontal field, go below the first control
                            let messageSlot
                            if (first) {
                                message = this.message
                                messageSlot = this.$slots.message
                                first = false
                            }
                            // Options API does not seem to provide a way to type injected values
                            const parentField = this.parent as ComponentPublicInstance | null
                            return createElement(
                                // parentField.$.type is supposed to be BField
                                // it falls back to `resolveComponent('b-field')`
                                // but won't work unless `BField` is globally registered
                                // should not be a problem as long as `BFieldBody` is properly used
                                parentField ? parentField.$.type : resolveComponent('b-field'),
                                {
                                    type: this.type,
                                    message,
                                },
                                messageSlot
                                    ? { default: () => element, message: messageSlot }
                                    : () => element,
                            )
                        })
                    )
                },
            },
        )
    },
})
</script>
