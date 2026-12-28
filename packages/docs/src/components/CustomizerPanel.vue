<template>
    <!-- `showModal()` puts it above the rest of the page, keeps the focus in it, closes it with
         Esc and returns the focus to the button -->
    <dialog
        ref="dialog"
        class="customizer-panel"
        aria-labelledby="customizer-title"
        @close="emit('close')"
        @mousedown.self="dialog!.close()">
        <div class="customizer-content">
            <div class="customizer-header">
                <h2 id="customizer-title" class="customizer-title">Customize</h2>
                <button
                    type="button"
                    class="customizer-close"
                    aria-label="Close customizer"
                    @click="dialog!.close()">
                    <b-icon icon="close" />
                </button>
            </div>

            <div class="customizer-body">
                <p class="customizer-note">
                    Changes the look of these docs. The results in Learn and the Playground keep
                    their own look.
                </p>

                <div class="customizer-section">
                    <h3 class="customizer-section-title">Colors</h3>
                    <div v-for="(label, key) in COLOR_LABELS" :key="key" class="customizer-row">
                        <label :for="`customizer-${key}`">{{ label }}</label>
                        <input
                            :id="`customizer-${key}`"
                            type="color"
                            :value="values[key]"
                            @input="setValue(key, inputOf($event).value)" />
                    </div>
                </div>

                <div v-for="group in sliderGroups" :key="group.title" class="customizer-section">
                    <h3 class="customizer-section-title">{{ group.title }}</h3>
                    <template v-for="slider in group.sliders" :key="slider.key">
                        <div class="customizer-row">
                            <label :for="`customizer-${slider.key}`">{{ slider.label }}</label>
                            <span class="customizer-value" aria-hidden="true">{{
                                textOf(slider)
                            }}</span>
                        </div>
                        <input
                            :id="`customizer-${slider.key}`"
                            type="range"
                            class="customizer-slider"
                            :min="slider.min"
                            :max="slider.max"
                            :step="slider.step"
                            :value="values[slider.key]"
                            :aria-valuetext="textOf(slider)"
                            @input="setValue(slider.key, inputOf($event).valueAsNumber)" />
                    </template>
                </div>

                <div class="customizer-section">
                    <h3 id="customizer-component" class="customizer-section-title">
                        Component variables
                    </h3>
                    <select
                        v-model="component"
                        class="customizer-select"
                        aria-labelledby="customizer-component">
                        <option value="">Select a component…</option>
                        <option v-for="name in componentNames" :key="name" :value="name">
                            {{ nameOf(name) }}
                        </option>
                    </select>

                    <div v-if="component" class="customizer-var-list">
                        <div
                            v-for="variable in VARIABLES[component]"
                            :key="variable.name"
                            class="customizer-var-entry">
                            <label class="customizer-var-name" :for="`customizer${variable.name}`">
                                {{ variable.name.replace(/^--bulma-/, '') }}
                            </label>
                            <span
                                :id="`customizer${variable.name}-text`"
                                class="customizer-var-desc">
                                {{ variable.description }}
                            </span>
                            <input
                                :id="`customizer${variable.name}`"
                                type="text"
                                class="customizer-var-input"
                                :aria-describedby="`customizer${variable.name}-text`"
                                :placeholder="variable.default"
                                :value="componentVariables[component]?.[variable.name] ?? ''"
                                @change="
                                    setComponentVariable(
                                        component,
                                        variable.name,
                                        inputOf($event).value,
                                    )
                                " />
                        </div>
                    </div>
                </div>
            </div>

            <div class="customizer-footer">
                <button type="button" class="button is-light" @click="reset">Reset</button>
                <button
                    type="button"
                    class="button"
                    :class="isCopied ? 'is-success' : 'is-primary'"
                    @click="copy">
                    {{ isCopied ? 'Copied!' : 'Copy CSS' }}
                </button>
                <span class="is-sr-only" role="status">{{
                    isCopied ? 'Copied to clipboard' : ''
                }}</span>
            </div>
        </div>
    </dialog>
</template>

<script lang="ts">
import { stripHtmlTags } from '@/utils'

const files = import.meta.glob<{
    default?: { css?: string; description: string; default: string }[]
}>('../pages/components/*/variables/*.ts', { eager: true })

/** The CSS variables of each component, from the tables of its docs page. */
const VARIABLES: Record<string, { name: string; description: string; default: string }[]> = {}
for (const [path, { default: rows = [] }] of Object.entries(files)) {
    const variables = rows
        .filter(({ css }) => css)
        .map((row) => ({
            name: stripHtmlTags(row.css!).trim(),
            description: row.description,
            default: stripHtmlTags(row.default).trim(),
        }))
    const component = /components\/(\w+)\/variables/.exec(path)?.[1]
    if (component && variables.length) VARIABLES[component] = variables
}
const componentNames = Object.keys(VARIABLES).sort()
</script>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { BIcon } from 'buefy'

import { COLOR_LABELS, useCustomizer } from '@/composables/useCustomizer'
import type { NumberKey } from '@/composables/useCustomizer'

interface Slider {
    key: NumberKey
    label: string
    min: number
    max: number
    step: number
    unit: string
    digits?: number
}

const sliderGroups: { title: string; sliders: Slider[] }[] = [
    {
        title: 'Shape',
        sliders: [{ key: 'radius', label: 'Border radius', min: 0, max: 20, step: 1, unit: 'px' }],
    },
    {
        title: 'Typography',
        sliders: [
            {
                key: 'sizeNormal',
                label: 'Base font size',
                min: 0.75,
                max: 1.25,
                step: 0.05,
                unit: 'rem',
                digits: 2,
            },
        ],
    },
    {
        title: 'Animations',
        sliders: [
            { key: 'speedSlow', label: 'Speed slow', min: 0, max: 500, step: 10, unit: 'ms' },
            { key: 'speedSlower', label: 'Speed slower', min: 0, max: 500, step: 10, unit: 'ms' },
        ],
    },
]

const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: [] }>()

const { values, componentVariables, setValue, setComponentVariable, reset, toCss } = useCustomizer()
const route = useRoute()
const dialog = ref<HTMLDialogElement>()
const component = ref('')
const isCopied = ref(false)

const inputOf = (event: Event) => event.target as HTMLInputElement
const textOf = ({ key, unit, digits = 0 }: Slider) => values[key].toFixed(digits) + unit

function nameOf(name: string): string {
    const label = name[0].toUpperCase() + name.slice(1)
    return componentVariables[name] ? `${label} (changed)` : label
}

async function copy() {
    await navigator.clipboard.writeText(toCss())
    isCopied.value = true
    setTimeout(() => {
        isCopied.value = false
    }, 2000)
}

// Starts with the component of the page
watch(
    () => route.path,
    (path) => {
        const name = path.split('/').at(-1)!
        if (VARIABLES[name]) component.value = name
    },
    { immediate: true },
)
watch(
    () => props.open,
    (isOpen) => isOpen && dialog.value!.showModal(),
)
onMounted(() => {
    if (props.open) dialog.value!.showModal()
})
</script>
