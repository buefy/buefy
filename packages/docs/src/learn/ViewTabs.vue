<template>
    <div class="view-tabs">
        <div class="tabs is-toggle is-fullwidth">
            <ul role="tablist" :aria-label="label">
                <li
                    v-for="view in views"
                    :key="view.id"
                    role="presentation"
                    :class="{ 'is-active': view.id === modelValue }">
                    <button
                        :id="`${view.id}-tab`"
                        ref="buttons"
                        type="button"
                        role="tab"
                        :aria-selected="view.id === modelValue"
                        :aria-controls="`${view.id}-view`"
                        :tabindex="view.id === modelValue ? 0 : -1"
                        @click="$emit('update:modelValue', view.id)"
                        @keydown="onKeydown">
                        {{ view.label }}
                        <template v-if="view.note">
                            <span class="view-tabs-dot" />
                            <span class="is-sr-only">({{ view.note }})</span>
                        </template>
                    </button>
                </li>
            </ul>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

/**
 * Tabs for the parts of a page that are next to each other on a wide screen. The page keeps all
 * of them mounted, with `<id>-view` as their id. `BTabs` can't be used, because its content
 * would have to be inside it on a wide screen too.
 */
const props = defineProps<{
    modelValue: string
    /** `note` shows as a red dot, with the text for screen readers. */
    views: { id: string; label: string; note?: string }[]
    label: string
}>()
const emit = defineEmits<{ 'update:modelValue': [id: string] }>()

const buttons = ref<HTMLButtonElement[]>([])

function onKeydown(event: KeyboardEvent) {
    const last = props.views.length - 1
    const index = props.views.findIndex(({ id }) => id === props.modelValue)
    const targets: Record<string, number> = {
        ArrowLeft: index ? index - 1 : last,
        ArrowRight: index < last ? index + 1 : 0,
        Home: 0,
        End: last,
    }
    if (!Object.hasOwn(targets, event.key)) return
    event.preventDefault()
    const { id } = props.views[targets[event.key]]
    emit('update:modelValue', id)
    // The tabs stick to the top of the window, so they are visible already
    buttons.value.find((button) => button.id === `${id}-tab`)?.focus({ preventScroll: true })
}
</script>

<style scoped>
.view-tabs {
    position: sticky;
    z-index: 6;
    top: 0;
    padding: 0.5rem 0.75rem;
    border-bottom: 1px solid var(--bulma-border-weak);
    background: var(--bulma-scheme-main);
}
/* It would cut the line around the tab that has the focus */
.view-tabs .tabs {
    overflow: visible;
}
.view-tabs button:focus-visible {
    z-index: 1;
    outline: 2px solid var(--color-link-text);
    outline-offset: 2px;
}
.view-tabs button {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    min-height: 2.75rem;
    border: 1px solid var(--bulma-border);
    color: var(--bulma-text-strong);
    font-weight: 600;
    cursor: pointer;
}
.view-tabs li:first-child button {
    border-radius: var(--bulma-radius) 0 0 var(--bulma-radius);
}
.view-tabs li:last-child button {
    border-radius: 0 var(--bulma-radius) var(--bulma-radius) 0;
}
.view-tabs .is-active button {
    border-color: var(--color-brand);
    color: #fff;
    background: var(--color-brand);
}
@media (forced-colors: active) {
    .view-tabs .is-active button {
        border-color: Highlight;
        color: HighlightText;
        background: Highlight;
        forced-color-adjust: none;
    }
}
.view-tabs-dot {
    width: 0.5rem;
    height: 0.5rem;
    margin-left: 0.375rem;
    border: 1px solid #fff;
    border-radius: 50%;
    background: var(--bulma-danger);
}
</style>
