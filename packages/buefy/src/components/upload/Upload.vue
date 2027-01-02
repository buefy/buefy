<template>
    <label v-bind="rootPartAttrs">
        <template v-if="!dragDrop">
            <slot />
        </template>

        <div
            v-else
            :class="dropzonePartClass"
            @dragenter.prevent="updateDragDropFocus(true)"
            @dragover.prevent="updateDragDropFocus(true)"
            @dragleave.prevent="updateDragDropFocus(false)"
            @mouseover.prevent="updateDragDropFocus(true)"
            @mouseout.prevent="updateDragDropFocus(false)"
            @drop.prevent="onFileChange">
            <slot />
        </div>

        <input
            ref="input"
            type="file"
            v-bind="getInputAttrs()"
            :multiple="multiple"
            :accept="accept"
            :disabled="disabledOrUndefined"
            @change="onFileChange" />
    </label>
</template>

<script lang="ts">
import { defineComponent, mergeProps } from 'vue'
import type { PropType } from 'vue'
import type { ExtractComponentProps } from '../../utils/helpers'
import CompatFallthroughMixin from '../../utils/CompatFallthroughMixin'
import { buefyClass } from '../../utils/cssAdapter'
import type { CssClasses } from '../../utils/cssAdapter'
import { localeProp, statusIconProp, useFormElementMixin } from '../../utils/FormElementMixin'
import { File } from '../../utils/ssr'

const matchesMimeType = (type: string, accepted: string) => {
    if (accepted === '*' || accepted === '*/*') return true
    if (type.toLowerCase() === accepted.toLowerCase()) return true
    try {
        // `image/*`, or a part of a type
        return new RegExp(accepted, 'i').test(type)
    } catch {
        return false
    }
}

const Upload = defineComponent({
    name: 'BUpload',
    // In vue/compat mode, INSTANCE_LISTENERS defaults to true and strips
    // event listeners out of $attrs, breaking the v-bind="fallthroughAttrs" forwarding below.
    compatConfig: { INSTANCE_LISTENERS: false },
    mixins: [CompatFallthroughMixin, useFormElementMixin<HTMLInputElement>()],
    props: {
        /** @deprecated Has no effect on this component. Set the size and icons on what is in the slot. */
        size: String,
        /** @deprecated Has no effect on this component. Set the size and icons on what is in the slot. */
        icon: String,
        /** @deprecated Has no effect on this component. Set the size and icons on what is in the slot. */
        iconPack: String,
        /** @deprecated Has no effect on this component. */
        maxlength: [Number, String],
        /** @deprecated Has no effect on this component. */
        locale: localeProp,
        /** @deprecated Has no effect on this component. */
        statusIcon: statusIconProp,
        modelValue: {
            type: [Object, Function, File, Array] as PropType<File | Array<File> | null>,
        },
        multiple: Boolean,
        disabled: Boolean,
        accept: String,
        dragDrop: Boolean,
        type: {
            type: String,
            default: 'is-primary',
        },
        native: {
            type: Boolean,
            default: false,
        },
        expanded: {
            type: Boolean,
            default: false,
        },
        rounded: {
            type: Boolean,
            default: false,
        },
    },
    emits: {
        /* eslint-disable @typescript-eslint/no-unused-vars */
        invalid: () => true,
        'update:modelValue': (newValue: File | Array<File> | null) => true,
        /* eslint-enable @typescript-eslint/no-unused-vars */
    },
    data() {
        return {
            newValue: this.modelValue,
            dragDropFocus: false,
            _elementRef: 'input',
        }
    },
    computed: {
        rootPartAttrs() {
            const { rootAttrs, expanded, rounded } = this
            const classes = ['upload control', { 'is-expanded': expanded, 'is-rounded': rounded }]
            return {
                ...rootAttrs,
                class: this.buefyClass('upload', classes, undefined, rootAttrs.class),
            }
        },
        dropzonePartClass(): CssClasses {
            const classes = [
                'upload-draggable',
                this.type,
                {
                    'is-loading': this.loading,
                    'is-disabled': this.disabled,
                    'is-hovered': this.dragDropFocus,
                    'is-expanded': this.expanded,
                },
            ]
            return this.buefyClass('upload.dropzone', classes)
        },
        disabledOrUndefined() {
            return this.disabled || undefined
        },
    },
    watch: {
        modelValue(value) {
            this.newValue = value
            if (!value || (Array.isArray(value) && value.length === 0)) {
                ;(this.$refs.input as HTMLInputElement).value = ''
            }
            !this.isValid && !this.dragDrop && this.checkHtml5Validity()
        },
    },
    methods: {
        buefyClass,
        /** Not in the template, where an input without a class would get an empty one. */
        getInputAttrs() {
            return mergeProps(this.fallthroughAttrs, { class: this.buefyClass('upload.input') })
        },
        onFileChange(event: Event) {
            if (this.disabled || this.loading) return
            if (this.dragDrop) this.updateDragDropFocus(false)
            const value =
                (event.target as HTMLInputElement)!.files ??
                (event as DragEvent).dataTransfer!.files ??
                []

            if (value.length === 0) {
                if (!this.newValue) return
                if (this.native) this.newValue = null
            } else if (!this.multiple) {
                // only one element in case drag drop mode and isn't multiple
                if (this.dragDrop && value.length !== 1) return
                else {
                    const file = value[0]
                    if (this.checkType(file)) this.newValue = file
                    else if (this.newValue) {
                        this.newValue = null
                        this.clearInput()
                    } else {
                        // Force input back to empty state and recheck validity
                        this.clearInput()
                        this.checkHtml5Validity()
                        return
                    }
                }
            } else {
                // always new values if native or undefined local
                let newValues = false
                if (this.native || !this.newValue) {
                    this.newValue = []
                    newValues = true
                }
                for (let i = 0; i < value.length; i++) {
                    const file = value[i]
                    if (this.checkType(file) && Array.isArray(this.newValue)) {
                        this.newValue.push(file)
                        newValues = true
                    }
                }
                if (!newValues) return
            }
            this.$emit('update:modelValue', this.newValue)
            !this.dragDrop && this.checkHtml5Validity()
        },
        clearInput() {
            ;(this.$refs.input as HTMLInputElement).value = ''
        },
        updateDragDropFocus(focus: boolean) {
            if (!this.disabled && !this.loading) {
                this.dragDropFocus = focus
            }
        },
        checkType(file: File) {
            if (!this.accept) return true
            const types = this.accept.split(',')
            if (types.length === 0) return true
            let valid = false
            for (let i = 0; i < types.length && !valid; i++) {
                const type = types[i].trim()
                if (type) {
                    if (type.substring(0, 1) === '.') {
                        // check extension
                        const extension = file.name.toLowerCase().slice(-type.length)
                        if (extension === type.toLowerCase()) {
                            valid = true
                        }
                    } else {
                        // check mime type
                        if (matchesMimeType(file.type, type)) {
                            valid = true
                        }
                    }
                }
            }
            if (!valid) this.$emit('invalid')
            return valid
        },
    },
})

export type UploadProps = ExtractComponentProps<typeof Upload>

export default Upload
</script>
