<template>
    <div class="lesson-bar">
        <nav class="breadcrumb" aria-label="breadcrumbs">
            <ul>
                <li class="is-learn"><router-link :to="{ name: 'learn' }">Learn</router-link></li>
                <li>
                    <router-link :to="{ name: 'learn', hash: `#${lesson.track.id}` }">
                        {{ lesson.track.title }}
                    </router-link>
                </li>
            </ul>
        </nav>
        <div class="lesson-bar-steps" aria-hidden="true">
            <i
                v-for="{ id } in all"
                :key="id"
                :class="{ 'is-done': isDone(id), 'is-now': id === lesson.id }" />
        </div>
        <b-dropdown
            aria-role="menu"
            :trigger-tabindex="-1"
            position="is-bottom-left"
            @update:model-value="open">
            <template #trigger="{ active }">
                <b-button
                    aria-haspopup="menu"
                    :aria-expanded="active"
                    :size="buttonSize"
                    icon-right="menu-down"
                    :label="`Lesson ${lesson.number} of ${all.length}`"
                    :aria-label="`Lesson ${lesson.number} of ${all.length}`" />
            </template>
            <b-dropdown-item
                v-for="item in all"
                :key="item.id"
                :value="item.page"
                aria-role="menuitem"
                class="lesson-bar-item"
                :class="{ 'is-now': item.id === lesson.id }"
                :aria-current="item.id === lesson.id ? 'page' : undefined">
                <b-icon
                    aria-hidden="true"
                    v-if="isDone(item.id)"
                    icon="check-circle"
                    size="is-small" />
                <span v-else class="icon is-small" />
                <span>
                    {{ item.number }}. {{ item.title }}
                    <span v-if="isDone(item.id)" class="is-sr-only">(done)</span>
                </span>
            </b-dropdown-item>
        </b-dropdown>
        <div class="lesson-bar-arrows">
            <b-button
                v-for="{ name, icon, target } in arrows"
                :key="name"
                tag="router-link"
                :to="{ name: target.page }"
                :size="buttonSize"
                :icon-left="icon"
                :title="`${name}: ${target.title}`"
                :aria-label="`${name}: ${target.title}`" />
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { BButton, BDropdown, BDropdownItem, BIcon } from 'buefy'

import { useLearnProgress } from './useLearnProgress'
import { useNarrow } from './useMedia'
import { lessonsOf } from '@/data/learn'
import type { Lesson } from '@/data/learn'

/** Where the reader is in the track, and the ways to its other lessons. */
const props = defineProps<{ lesson: Lesson }>()

const router = useRouter()
const { isDone } = useLearnProgress()
const isNarrow = useNarrow()
const buttonSize = computed(() => (isNarrow.value ? undefined : 'is-small'))

const all = computed(() => lessonsOf(props.lesson.track))
const arrows = computed(() =>
    [
        { name: 'Previous lesson', icon: 'chevron-left', step: -1 },
        { name: 'Next lesson', icon: 'chevron-right', step: 1 },
    ].flatMap(({ step, ...arrow }) => {
        const target = all.value[props.lesson.number - 1 + step]
        return target ? [{ ...arrow, target }] : []
    }),
)

const open = (name: string) => router.push({ name })
</script>

<style scoped>
.lesson-bar {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    min-height: 3.25rem;
    padding: 0.5rem 1.5rem;
    border-top: 1px solid var(--bulma-border-weak);
    border-bottom: 1px solid var(--bulma-border-weak);
    background: var(--bulma-scheme-main);
}
.lesson-bar .breadcrumb {
    flex: 1;
    min-width: 0;
    margin: 0;
    font-size: 0.9375rem;
}
.lesson-bar .breadcrumb li:first-child a {
    padding-left: 0;
}
.lesson-bar .breadcrumb a {
    color: var(--color-link-text);
}
.lesson-bar-steps {
    display: flex;
    gap: 4px;
}
/* Borders, because forced colors take the backgrounds away */
.lesson-bar-steps i {
    width: 1.5rem;
    height: 6px;
    border: 1px solid var(--color-text-muted);
    border-radius: 3px;
}
.lesson-bar-steps .is-done {
    border: 3px solid var(--bulma-success-on-scheme);
}
.lesson-bar-steps .is-now {
    border: 3px solid var(--color-link-text);
}
/* One color for all borders there, so the step of now is told apart by its shape */
@media (forced-colors: active) {
    .lesson-bar-steps .is-now {
        border-style: double;
    }
}
.lesson-bar-item {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    min-height: 2.75rem;
}
.lesson-bar-item .icon {
    flex: none;
}
.lesson-bar-item.is-now {
    color: var(--bulma-text-strong);
    background: var(--color-bg-subtle);
    font-weight: 700;
}
.lesson-bar-arrows {
    display: flex;
    gap: 0.25rem;
}
@media (max-width: 768px) {
    .lesson-bar {
        flex-wrap: wrap;
        gap: 0.5rem;
        padding: 0.375rem 0.75rem;
    }
    /* With large text, the title of the track gets a line of its own */
    .lesson-bar .breadcrumb {
        flex-basis: 6rem;
        white-space: normal;
    }
    .lesson-bar .is-learn,
    .lesson-bar-steps,
    .lesson-bar .breadcrumb li + li::before {
        display: none;
    }
    .lesson-bar .breadcrumb li:last-child,
    .lesson-bar .breadcrumb a {
        display: block;
        padding-left: 0;
    }
}
/* Small phones, and larger ones with large text */
@media (max-width: 22em) {
    .lesson-bar .breadcrumb {
        flex-basis: 100%;
    }
}
</style>
