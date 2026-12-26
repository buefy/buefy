<template>
    <div
        class="field"
        :class="rootClasses"
        :role="labelId ? 'group' : undefined"
        :aria-labelledby="$attrs['aria-label'] ? undefined : labelId">
        <div v-if="horizontal" class="field-label" :class="[customClass, fieldLabelSize]">
            <label
                v-if="hasLabel"
                ref="label"
                :id="labelId"
                :for="labelFor ?? controlId"
                :class="customClass"
                class="label">
                <slot v-if="$slots.label" name="label" />
                <template v-else>{{ label }}</template>
            </label>
        </div>
        <template v-else>
            <label
                v-if="hasLabel"
                ref="label"
                :id="labelId"
                :for="labelFor ?? controlId"
                :class="customClass"
                class="label">
                <slot v-if="$slots.label" name="label" />
                <template v-else>{{ label }}</template>
            </label>
        </template>
        <b-field-body
            v-if="horizontal"
            :message="newMessage ? formattedMessage : ''"
            :type="newType">
            <slot />
            <template v-if="$slots.message" #message>
                <slot name="message" :messages="formattedMessage" />
            </template>
        </b-field-body>
        <div v-else-if="hasInnerField" class="field-body">
            <b-field :addons="false" :type="type" :class="innerFieldClasses">
                <slot />
            </b-field>
        </div>
        <template v-else>
            <slot />
        </template>
        <p v-if="hasMessage && !horizontal" class="help" :class="newType">
            <slot v-if="$slots.message" name="message" :messages="formattedMessage" />
            <template v-else>
                <template v-for="(mess, i) in formattedMessage">
                    {{ mess }}
                    <br :key="i" v-if="i + 1 < formattedMessage.length" />
                </template>
            </template>
        </p>
    </div>
</template>

<script lang="ts">
import { defineComponent, markRaw } from 'vue'
import type { PropType, VNode } from 'vue'

import config from '../../utils/config'
import { isFragment, isTag } from '../../utils/helpers'
import BFieldBody from './FieldBody.vue'

/*
 * Type of the `type` prop of `BField`.
 *
 * @public
 */
export type FieldTypeProp = string | Record<string, boolean>

/*
 * Type of individual message items in the `message` prop of `BField`.
 *
 * @public
 */
export type FieldMessagePropItem = string | Record<string, string>

/*
 * Type of the `message` prop of `BField`.
 *
 * @public
 */
export type FieldMessageProp = FieldMessagePropItem | FieldMessagePropItem[]

/*
 * A form component inside of a field, see FieldControlMixin. The members of
 * fields use `unknown` instead, which keeps this out of the published types.
 */
interface FieldControl {
    $el: Node
    // the closest field
    labelingField: unknown
    // the element for the `for` of a label, if there is one
    getLabelTarget(): HTMLElement | null | undefined
}

// the members that fields use of each other
interface FieldInstance {
    parent: unknown
    labelScope: unknown
    hasLabel: unknown
    controls: Set<unknown>
    updateLabel(): void
}

// the field, and the fields around it in the same scope, from the inside out
function withOuterFields(inner: unknown) {
    const fields = []
    let field = inner as FieldInstance | null
    while (field && field.labelScope === (inner as FieldInstance).labelScope) {
        fields.push(field)
        field = (field.parent as FieldInstance | false) || null
    }
    return fields
}

// one counter for the page, so that separate apps can't use the same id
let nextId = 1

function createId(prefix: string) {
    let id
    // another copy of Buefy may count too
    do id = `${prefix}-${nextId++}`
    while (document.getElementById(id))
    return id
}

const Field = defineComponent({
    name: 'BField',
    components: { BFieldBody },
    provide() {
        return {
            BField: this,
        }
    },
    inject: {
        parent: {
            from: 'BField',
            default: false,
        }, // Used internally only when using Field in Field
        labelScope: {
            from: 'BLabelScope',
            default: null,
        }, // see FieldControlMixin
    },
    props: {
        type: {
            type: [String, Object] as PropType<FieldTypeProp>,
            default: undefined,
        },
        label: String,
        labelFor: String,
        message: {
            type: [String, Array, Object] as PropType<FieldMessageProp>,
            default: undefined,
        },
        grouped: Boolean,
        groupMultiline: Boolean,
        position: String,
        expanded: Boolean,
        horizontal: Boolean,
        addons: {
            type: Boolean,
            default: true,
        },
        customClass: String,
        labelPosition: {
            type: String,
            default: () => {
                return config.defaultFieldLabelPosition
            },
        },
    },
    data() {
        return {
            newType: this.type as FieldTypeProp | null,
            newMessage: this.message as FieldMessageProp | null,
            fieldLabelSize: null as string | null,
            numberInputClasses: [] as string[],
            // all form components inside, also those in nested fields
            controls: markRaw(new Set<unknown>()),
            // the element that the label points to without a `label-for`
            controlId: undefined as string | undefined,
            // set when the label is the name of a group
            labelId: undefined as string | undefined,
            // for computed properties, because `$slots` isn't reactive
            hasLabelSlot: !!this.$slots.label,
            hasMessageSlot: !!this.$slots.message,
            _isField: true, // Used internally by Input and Select
        }
    },
    computed: {
        rootClasses() {
            return [
                {
                    'is-expanded': this.expanded,
                    'is-horizontal': this.horizontal,
                    'is-floating-in-label':
                        this.hasLabel && !this.horizontal && this.labelPosition === 'inside',
                    'is-floating-label':
                        this.hasLabel && !this.horizontal && this.labelPosition === 'on-border',
                },
                this.numberInputClasses,
            ]
        },
        innerFieldClasses() {
            return [
                this.fieldType(),
                this.newPosition,
                {
                    'is-grouped-multiline': this.groupMultiline,
                },
            ]
        },
        hasInnerField() {
            // A horizontal field renders its own field body (see the template),
            // so `grouped` and addons don't add an inner field there (#4031).
            return !this.horizontal && (this.grouped || this.groupMultiline || this.hasAddons())
        },
        /*
         * Correct Bulma class for the side of the addon or group.
         *
         * This is not kept like the others (is-small, etc.),
         * because since 'has-addons' is set automatically it
         * doesn't make sense to teach users what addons are exactly.
         */
        newPosition() {
            if (this.position === undefined) return

            const position = this.position.split('-')
            if (position.length < 1) return

            const prefix = this.grouped ? 'is-grouped-' : 'has-addons-'

            if (this.position) return prefix + position[1]
            return undefined
        },
        /*
         * Formatted message in case it's an array
         * (each element is separated by <br> tag)
         */
        formattedMessage() {
            const parentField = this.parent as InstanceType<typeof Field> | null
            if (parentField && parentField.hasInnerField) {
                return '' // Message will be displayed in parent field
            }
            if (typeof this.newMessage === 'string') {
                return [this.newMessage]
            }
            const messages = []
            if (Array.isArray(this.newMessage)) {
                this.newMessage.forEach((message) => {
                    if (typeof message === 'string') {
                        messages.push(message)
                    } else {
                        for (const key in message) {
                            if (message[key]) {
                                messages.push(key)
                            }
                        }
                    }
                })
            } else {
                for (const key in this.newMessage) {
                    if (this.newMessage[key]) {
                        messages.push(key)
                    }
                }
            }
            return messages.filter((m) => !!m)
        },
        hasLabel() {
            return this.label || (this.hasLabelSlot ? this.$slots.label : undefined)
        },
        hasMessage() {
            const parentField = this.parent as InstanceType<typeof Field> | null
            return (
                ((!parentField || !parentField.hasInnerField) && this.newMessage) ||
                (this.hasMessageSlot ? this.$slots.message : undefined)
            )
        },
    },
    watch: {
        hasLabel() {
            this.updateLabels()
        },
        labelFor() {
            this.updateLabels()
        },

        /*
         * Set internal type when prop change.
         */
        type(value) {
            this.newType = value
        },

        /*
         * Set internal message when prop change.
         */
        message(value) {
            // we deep comparison here becase an innner Field of another Field
            // receives the message as a brand new array every time, so simple
            // identity check won't work and will end up with infinite
            // recursions
            // https://github.com/buefy/buefy/issues/4018#issuecomment-1985026234
            if (JSON.stringify(value) !== JSON.stringify(this.newMessage)) {
                this.newMessage = value
            }
        },

        /*
         * Set parent message if we use Field in Field.
         */
        newMessage(value) {
            const parentField = this.parent as InstanceType<typeof Field> | null
            if (parentField && parentField.hasInnerField) {
                if (!parentField.type) {
                    parentField.newType = this.newType
                }
                if (!parentField.message) {
                    parentField.newMessage = value
                }
            }
        },
    },
    methods: {
        /*
         * Called by FieldControlMixin. A control in another scope, like the
         * search input in a dropdown, isn't labeled by this field.
         */
        registerControl(control: unknown) {
            if ((control as FieldInstance).labelScope !== this.labelScope) return
            withOuterFields(this).forEach(({ controls }) => controls.add(control))
            this.updateLabels()
        },
        unregisterControl(control: unknown) {
            withOuterFields(this).forEach(({ controls }) => controls.delete(control))
            this.updateLabels()
        },
        // Outer fields may lose or get a control when this one changes
        updateLabels() {
            withOuterFields(this).forEach((field) => field.updateLabel())
        },
        /*
         * Links the label to the only control, or makes it the name of a group.
         */
        updateLabel() {
            const controls = this.hasLabel && this.labelFor == null ? this.getLabeledControls() : []
            const target =
                controls.length === 1 && this.isClosestLabelOf(controls[0])
                    ? (controls[0] as FieldControl).getLabelTarget()
                    : undefined
            if (target && !target.id) target.id = createId('b-control')
            this.controlId = target?.id
            this.labelId =
                controls.length > 0 && !target ? (this.labelId ?? createId('b-label')) : undefined
        },
        // Stops at two, which is enough to know that it is a group
        getLabeledControls() {
            const label = this.$refs.label as HTMLElement | undefined
            const found: unknown[] = []
            for (const control of this.controls) {
                const { $el } = control as FieldControl
                const target = (control as FieldControl).getLabelTarget()
                const isHidden = (target as HTMLInputElement | null | undefined)?.type === 'hidden'
                if (!isHidden && !label?.contains($el)) found.push(control)
                if (found.length === 2) break
            }
            return found
        },
        /*
         * Horizontal and grouped fields wrap their controls in fields without a
         * label.
         */
        isClosestLabelOf(control: unknown) {
            const fields = withOuterFields((control as FieldControl).labelingField)
            return fields.find((field) => field.hasLabel) === (this as unknown)
        },
        /*
         * Field has addons if there are more than one slot
         * (element / component) in the Field.
         * Or is grouped when prop is set.
         * Is a method to be called when component re-render.
         */
        fieldType() {
            if (this.grouped) return 'is-grouped'
            if (this.hasAddons()) return 'has-addons'
        },
        hasAddons() {
            let renderedNode = 0
            if (this.$slots.default) {
                const countTags = (nodes: VNode[]): number =>
                    nodes.reduce((i, node) => {
                        if (isFragment(node) && Array.isArray(node.children)) {
                            return i + countTags(node.children as VNode[])
                        }
                        return isTag(node) ? i + 1 : i
                    }, 0)
                renderedNode = countTags(this.$slots.default())
            }
            return renderedNode > 1 && this.addons && !this.horizontal
        },
        // called by a number input if it is a direct child.
        wrapNumberinput({ controlsPosition, size }: { controlsPosition?: string; size?: string }) {
            const classes = ['has-numberinput']
            if (controlsPosition) {
                classes.push(`has-numberinput-${controlsPosition}`)
            }
            if (size) {
                classes.push(`has-numberinput-${size}`)
            }
            this.numberInputClasses = classes
        },
    },
    // The app can add or remove a slot. This runs before the template uses them.
    beforeUpdate() {
        this.hasLabelSlot = !!this.$slots.label
        this.hasMessageSlot = !!this.$slots.message
    },
    mounted() {
        if (this.horizontal) {
            // Bulma docs: .is-normal for any .input or .button
            const elements = this.$el.querySelectorAll(
                '.input, .select, .button, .textarea, .b-slider',
            )
            if (elements.length > 0) {
                this.fieldLabelSize = 'is-normal'
            }
        }
    },
})

export default Field
</script>
