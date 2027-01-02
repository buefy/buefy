<template>
    <div
        :class="rootPartClass"
        role="progressbar"
        :aria-valuenow="value"
        :aria-valuemax="parentProgress.max"
        aria-valuemin="0"
        :style="{ width: barWidth }">
        <p v-if="newShowValue" :class="buefyClass('progress.bar-value', 'progress-value')">
            <slot>{{ newValue }}</slot>
        </p>
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { buefyClass } from '../../utils/cssAdapter'
import type { CssClasses } from '../../utils/cssAdapter'
import type { ExtractComponentProps } from '../../utils/helpers'
import Progress, { PROGRESS_INJECTION_KEY } from './Progress.vue'

type ProgressInstance = InstanceType<typeof Progress>

const ProgressBar = defineComponent({
    name: 'BProgressBar',
    inject: {
        parent: {
            from: PROGRESS_INJECTION_KEY,
            default: undefined,
        },
    },
    props: {
        type: {
            type: [String],
            default: undefined,
        },
        value: {
            type: Number,
            default: undefined,
        },
        showValue: {
            type: Boolean,
            default: false,
        },
    },
    computed: {
        rootPartClass(): CssClasses {
            return this.buefyClass('progress.bar', ['progress-bar', this.newType])
        },
        parentProgress() {
            return this.parent as ProgressInstance
        },
        newType() {
            return [this.parentProgress.size, this.type || this.parentProgress.type]
        },
        newShowValue() {
            return this.showValue || this.parentProgress.showValue
        },
        newValue() {
            return this.parentProgress.calculateValue(this.value)
        },
        barWidth() {
            return `${((this.value === undefined ? 0 : this.value) * 100) / this.parentProgress.max}%`
        },
    },
    methods: { buefyClass },
})

export type ProgressBarProps = ExtractComponentProps<typeof ProgressBar>

export default ProgressBar
</script>
