<template>
    <div
        :class="fieldPartClass"
        :role="labelId ? 'group' : undefined"
        :aria-labelledby="$attrs['aria-label'] ? undefined : labelId"
        :aria-describedby="labelId && isGroupDescribed ? messageId : undefined">
        <div v-if="horizontal" :class="labelColumnPartClass">
            <label
                v-if="hasLabel"
                ref="label"
                :id="labelId"
                :for="labelFor ?? controlId"
                :class="[customClass, labelPartClass]">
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
                :class="[customClass, labelPartClass]">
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
        <div v-else-if="hasInnerField" :class="bodyPartClass">
            <b-field :addons="false" :type="type" v-bind="groupPartAttrs">
                <slot />
            </b-field>
        </div>
        <template v-else>
            <slot />
        </template>
        <p
            v-if="hasMessage && !horizontal"
            ref="message"
            :id="getMessageId()"
            :class="messagePartClass">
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

import { currentConfig } from '../../utils/appConfig'
import { buefyClass, getRootPartAttrs } from '../../utils/cssAdapter'
import type { CssRootPart } from '../../utils/cssAdapter'
import { isFragment, isTag } from '../../utils/helpers'
import { isKnown } from '../../utils/knownElements'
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
    // not an element if the control renders nothing or has several roots
    $el: Node
    // the closest field
    labelingField: unknown
    $attrs: Record<string, unknown>
    // the element for the `for` of a label, if there is one
    getLabelTarget(): HTMLElement | null | undefined
    // the elements that a message describes
    getDescribedElements(): HTMLElement[]
}

// the members that fields use of each other
interface FieldInstance {
    parent: unknown
    labelScope: unknown
    hasLabel: unknown
    controls: Set<unknown>
    pendingControls: Set<unknown>
    messageId: string | undefined
    isInvalid: boolean
    $refs: Record<string, unknown>
    updateLabel(): void
    messageRequests: number
    isMessageFor(control: unknown): boolean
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

// describes all controls at the end of this tick, and those that also changed only once
function requestDescriptions(
    field: Pick<FieldInstance, 'controls' | 'pendingControls' | 'messageRequests'>,
) {
    field.controls.forEach((control) => field.pendingControls.add(control))
    field.messageRequests++
}

// a checkbox in a label, or a form component in a message
function isInLabelOrMessage({ $el }: FieldControl, fields: FieldInstance[]) {
    return fields.some(({ $refs }) =>
        [$refs.label, $refs.message].some((el) => (el as HTMLElement | undefined)?.contains($el)),
    )
}

function isHidden(element: HTMLElement) {
    return (element as HTMLInputElement).type === 'hidden'
}

// what fields added to controls, to tell it from what the app or another library added
const addedAttributes = new WeakMap<HTMLElement, Record<string, string | undefined>>()

/*
 * Adds, changes or removes an attribute of a control, unless the app sets it.
 * Checkboxes and others put the attributes of the app on their root instead of
 * the native element. It gets those of the field then.
 *
 * Not a part of the templates of the controls, because the native element can
 * be several components deep.
 */
function setControlAttribute(
    { $attrs, $el }: FieldControl,
    element: HTMLElement,
    name: 'aria-describedby' | 'aria-invalid',
    value: string | undefined,
) {
    // the root is a comment or text if the server rendered no control here, or
    // if the control has several roots
    const isOnRoot = $el instanceof Element && $el !== element && $el.hasAttribute(name)
    if ($attrs[name] != null && !isOnRoot) return
    const current = element.getAttribute(name)
    const added = addedAttributes.get(element) ?? {}
    if (current !== null && current !== added[name]) return
    if (value === undefined) {
        element.removeAttribute(name)
    } else if (current !== value) {
        element.setAttribute(name, value)
    }
    addedAttributes.set(element, { ...added, [name]: value })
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
        /** Only for components of Buefy, see `getRootPartAttrs()`. */
        cssPart: Object as PropType<CssRootPart>,
        labelPosition: {
            type: String,
            default: () => {
                return currentConfig().defaultFieldLabelPosition
            },
        },
    },
    data() {
        return {
            newType: this.type as FieldTypeProp | null,
            newMessage: this.message as FieldMessageProp | null,
            fieldLabelSize: null as string | null,
            numberInputClasses: [] as string[],
            // the same as data, for the `cssAdapter` option
            _numberinput: undefined as { controlsPosition?: string; size?: string } | undefined,
            // all form components inside, also those in nested fields
            controls: markRaw(new Set<unknown>()),
            // the element that the label points to without a `label-for`
            controlId: undefined as string | undefined,
            // set when the label is the name of a group
            labelId: undefined as string | undefined,
            // for computed properties, because `$slots` isn't reactive
            hasLabelSlot: !!this.$slots.label,
            hasMessageSlot: !!this.$slots.message,
            // set while a message describes a form component inside
            messageId: undefined as string | undefined,
            // for form components without an element for the message
            isGroupDescribed: false,
            // form components to describe at the end of this tick
            pendingControls: markRaw(new Set<unknown>()),
            messageRequests: 0,
            _isField: true, // Used internally by Input and Select
        }
    },
    computed: {
        fieldPartClass(): unknown {
            return this.buefyClass(this.cssPart ?? 'field', ['field', this.rootClasses], () => ({
                horizontal: this.horizontal,
                expanded: this.expanded,
                labelPosition: this.hasLabel && !this.horizontal ? this.labelPosition : undefined,
                hasNumberinput: !!this.$data._numberinput,
                numberinputSize: this.$data._numberinput?.size,
                numberinputCompact: this.$data._numberinput?.controlsPosition === 'compact',
            }))
        },
        labelColumnPartClass(): unknown {
            return this.buefyClass(
                'field.label-column',
                ['field-label', this.fieldLabelSize],
                () => ({ size: this.fieldLabelSize }),
                this.customClass,
            )
        },
        labelPartClass(): unknown {
            return this.buefyClass('field.label', 'label', () => ({
                horizontal: this.horizontal,
            }))
        },
        bodyPartClass(): unknown {
            return this.buefyClass('field.body', 'field-body', () => ({
                horizontal: this.horizontal,
            }))
        },
        groupPartAttrs(): object {
            return getRootPartAttrs(this, 'field.group', this.innerFieldClasses, () => ({
                grouped: this.grouped,
                addons: !this.grouped && this.hasAddons(),
                multiline: this.groupMultiline,
                position: this.position?.split('-')[1],
            }))
        },
        messagePartClass(): unknown {
            return this.buefyClass('field.message', ['help', this.newType], () => ({
                type: this.newType,
            }))
        },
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
        isInvalid(): boolean {
            const type = this.newType
            const types =
                typeof type === 'string'
                    ? [type]
                    : Object.entries(type ?? {}).map(([name, isActive]) => (isActive ? name : ''))
            return types.some((name) => name.split(/\s+/).includes('is-danger'))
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
        // the app can change an object in place, which renders nothing
        isInvalid: {
            handler() {
                requestDescriptions(this)
            },
            flush: 'post',
        },
        // Once for all controls that change together, and never after unmounting. It runs before
        // the field renders again, so that new ids of the label and the message need one render.
        messageRequests() {
            const { messageId } = this
            this.updateMessage()
            if (this.messageId !== messageId) this.describeControls()
            else this.pendingControls.forEach((control) => this.describeControl(control))
            this.pendingControls.clear()
        },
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
        buefyClass,
        /*
         * Called by FieldControlMixin. A control in another scope, like the
         * search input in a dropdown, isn't labeled by this field.
         */
        registerControl(control: unknown) {
            if ((control as FieldInstance).labelScope !== this.labelScope) return
            withOuterFields(this).forEach(({ controls }) => controls.add(control))
            this.updateControl(control)
        },
        unregisterControl(control: unknown) {
            withOuterFields(this).forEach(({ controls }) => controls.delete(control))
            this.pendingControls.delete(control)
            this.updateLabels()
            this.requestMessageUpdate()
        },
        // Called by FieldControlMixin when the element of a control may have changed
        updateControl(control: unknown) {
            this.updateLabels()
            if (!this.controls.has(control)) return
            this.pendingControls.add(control)
            this.requestMessageUpdate()
        },
        // The message of an outer field can be for the same controls
        requestMessageUpdate() {
            withOuterFields(this).forEach((field) => field.messageRequests++)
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
                if (!(target && isHidden(target)) && !label?.contains($el)) found.push(control)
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
         * Creates the id of the message when there is a form component to
         * describe. Every render can add or remove the message.
         */
        updateMessage() {
            const controls = this.showsMessage() ? this.getDescribedControls() : []
            this.messageId =
                controls.length > 0 ? (this.messageId ?? createId('b-message')) : undefined
            this.isGroupDescribed = controls.some((elements) => elements.length === 0)
        },
        // The elements of each control that the message describes
        getDescribedControls() {
            return ([...this.controls] as FieldControl[])
                .filter((control) => this.isMessageFor(control))
                .filter(
                    (control) =>
                        !isInLabelOrMessage(control, withOuterFields(control.labelingField)),
                )
                .map((control) => control.getDescribedElements())
                .filter((elements) => elements.length === 0 || !elements.every(isHidden))
        },
        /*
         * Whether a message of this field is on the page. A horizontal field
         * shows it in the field around its first control.
         */
        showsMessage(): boolean {
            if (this.showsOuterMessage()) return false
            // An empty slot counts too: a component in it can show an error later,
            // which this field doesn't notice. No description is read until then.
            return !!this.$slots.message || (!!this.newMessage && this.formattedMessage.length > 0)
        },
        /*
         * Whether the message was passed on by the horizontal field around this
         * one. It describes all controls of that field, so that has the id.
         */
        showsOuterMessage(): boolean {
            return (
                this.$parent?.$options.name === BFieldBody.name &&
                !!(this.message || this.$slots.message)
            )
        },
        getMessageId(): string | undefined {
            return this.showsOuterMessage()
                ? (this.parent as unknown as FieldInstance).messageId
                : this.messageId
        },
        /*
         * A message of the app describes everything inside. One of the HTML5
         * validation isn't about the controls in nested fields.
         */
        isMessageFor(control: unknown): boolean {
            if (this.message || this.$slots.message) return true
            const closest = (control as FieldControl).labelingField
            return (
                closest === (this as unknown) ||
                // the field that this one adds around its controls
                (this.hasInnerField && (closest as FieldInstance).parent === (this as unknown))
            )
        },
        describeControls() {
            this.controls.forEach((control) => this.describeControl(control))
        },
        /*
         * Every control gets the attributes itself, also in a group: screen
         * readers don't read the description of a group reliably, and
         * `aria-invalid` isn't for groups.
         */
        describeControl(control: unknown) {
            const fields = withOuterFields((control as FieldControl).labelingField)
            const isIgnored = isInLabelOrMessage(control as FieldControl, fields)
            const ids = fields
                .filter(({ messageId }) => messageId)
                .filter((field) => field.isMessageFor(control))
                .map(({ messageId }) => messageId)
                .join(' ')
            // the closest field, which also gives the control its color
            const { isInvalid } = fields[0]
            for (const element of (control as FieldControl).getDescribedElements()) {
                const isSkipped = isIgnored || isHidden(element)
                // ARIA has it for a radio group, but not for a radio button or a button
                const canBeInvalid =
                    element.tagName !== 'BUTTON' && (element as HTMLInputElement).type !== 'radio'
                setControlAttribute(
                    control as FieldControl,
                    element,
                    'aria-describedby',
                    isSkipped || !ids ? undefined : ids,
                )
                setControlAttribute(
                    control as FieldControl,
                    element,
                    'aria-invalid',
                    !isSkipped && isInvalid && canBeInvalid ? 'true' : undefined,
                )
            }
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
            this.$data._numberinput = { controlsPosition, size }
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
            const hasControl = Array.from<Element>(this.$el.querySelectorAll('*')).some((element) =>
                isKnown(element, 'control', '.input, .select, .button, .textarea, .b-slider'),
            )
            if (hasControl) {
                this.fieldLabelSize = 'is-normal'
            }
        }
    },
    updated() {
        // the message may be for other controls now, without a new id
        requestDescriptions(this)
    },
})

export default Field
</script>
