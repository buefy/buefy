<template>
    <b-modal
        :model-value="isOpen"
        :width="560"
        :auto-focus="false"
        :custom-class="isOpen ? 'search-dialog is-shown' : 'search-dialog'"
        aria-role="dialog"
        aria-modal
        aria-label="Search the docs"
        close-button-aria-label="Close the search"
        @close="$emit('close')">
        <div class="search-box">
            <div class="search-field" @keydown="onKeydown">
                <b-input
                    ref="field"
                    v-model="term"
                    icon="magnify"
                    placeholder="Search the docs"
                    role="combobox"
                    aria-label="Search the docs"
                    aria-autocomplete="list"
                    aria-controls="search-results"
                    :aria-expanded="count > 0"
                    :aria-activedescendant="count ? optionId(active) : undefined"
                    autocomplete="off"
                    autocapitalize="off"
                    spellcheck="false"
                    enterkeyhint="go"
                    maxlength="64"
                    :has-counter="false" />
            </div>

            <div class="search-status" :class="{ 'is-sr-only': count || !hasTerm }">
                <p role="status">{{ status }}</p>
                <p v-if="hasTerm && !count">Try one word, such as the name of a component.</p>
            </div>

            <div
                v-show="count"
                id="search-results"
                ref="list"
                class="search-results"
                role="listbox"
                aria-label="Results">
                <div
                    v-for="(group, groupIndex) in groups"
                    :key="group.name"
                    role="group"
                    :aria-labelledby="`search-group-${groupIndex}`">
                    <div :id="`search-group-${groupIndex}`" class="search-group">
                        {{ group.name }}
                    </div>
                    <!-- Links, so that they open in a new tab as others do -->
                    <a
                        v-for="{ index, result } in group.results"
                        :id="optionId(index)"
                        :key="result.path"
                        class="search-result"
                        :class="{ 'is-active': index === active }"
                        :href="router.resolve(result.path).href"
                        role="option"
                        :aria-selected="index === active"
                        tabindex="-1"
                        @mousemove="active = index"
                        @click="onClick($event, result.path)">
                        <span class="search-result-title">
                            <component
                                :is="part.isMatch ? 'mark' : 'span'"
                                v-for="(part, partIndex) in markMatches(result.title, term)"
                                :key="partIndex"
                                >{{ part.text }}</component
                            >
                        </span>
                        <span class="search-result-text">{{ result.subtitle }}</span>
                    </a>
                </div>
            </div>

            <p class="search-keys is-hidden-touch">
                <span><kbd>↑</kbd> <kbd>↓</kbd> to choose</span>
                <span><kbd>Enter</kbd> to open</span>
                <span><kbd>Esc</kbd> to close</span>
            </p>
        </div>
    </b-modal>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { BInput, BModal } from 'buefy'

import { markMatches } from './results'
import type { Search } from './results'

/**
 * The dialog of the search. It only shows what `search` finds and says what was chosen, so the
 * results can come from anywhere.
 */
const props = defineProps<{ isOpen: boolean; search: Search }>()
const emit = defineEmits<{ close: []; choose: [path: string] }>()

const router = useRouter()
const term = ref('')
const active = ref(0)
const field = ref<InstanceType<typeof BInput>>()
const list = ref<HTMLElement>()

const optionId = (index: number) => `search-result-${index}`
const hasTerm = computed(() => term.value.trim() !== '')
const groups = computed(() => {
    let index = 0
    return props.search(term.value).map(({ name, results }) => ({
        name,
        results: results.map((result) => ({ index: index++, result })),
    }))
})
const results = computed(() => groups.value.flatMap((group) => group.results))
const count = computed(() => results.value.length)
const status = computed(() => {
    if (!hasTerm.value) return ''
    if (!count.value) return `No results for “${term.value.trim()}”`
    return count.value === 1 ? '1 result' : `${count.value} results`
})

watch(term, () => {
    active.value = 0
    if (list.value) list.value.scrollTop = 0
})
onMounted(() => field.value!.focus())

async function select(index: number) {
    active.value = Math.max(0, Math.min(index, count.value - 1))
    await nextTick()
    document.getElementById(optionId(active.value))?.scrollIntoView({ block: 'nearest' })
}

function onKeydown(event: KeyboardEvent) {
    // The keys choose a word of an input method, such as one for Japanese
    if (event.isComposing || !count.value) return
    // Home and End stay with the text
    const actions: Record<string, () => void> = {
        ArrowDown: () => select(active.value + 1),
        ArrowUp: () => select(active.value - 1),
        PageDown: () => select(count.value - 1),
        PageUp: () => select(0),
        Enter: () => emit('choose', results.value[active.value].result.path),
    }
    if (!Object.hasOwn(actions, event.key)) return
    event.preventDefault()
    actions[event.key]()
}

function onClick(event: MouseEvent, path: string) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    emit('choose', path)
}
</script>

<style lang="scss">
// They float above everything, also above the dialog
body:has(.search-dialog.is-shown) {
    // With `visibility` it comes back a frame too late to get the focus, because the site gives
    // every property a very short transition for people who want less motion
    .customizer-wrapper {
        display: none;
    }
    .customizer-backdrop,
    .customizer-panel {
        visibility: hidden;
    }
}

.search-dialog.modal {
    justify-content: flex-start;

    .modal-content {
        overflow: visible;
        width: calc(100% - 1.5rem);
        margin: 4rem auto 0;
        max-height: none;
    }
    .search-box {
        display: flex;
        flex-direction: column;
        max-height: calc(100vh - 5rem);
        // without the keyboard of a phone
        max-height: calc(100dvh - 5rem);
        overflow: hidden;
        border: 1px solid var(--bulma-border);
        border-radius: 0.75rem;
        background: var(--bulma-scheme-main);
        box-shadow: var(--shadow-lg);
        color: var(--color-text);
    }
    .search-field {
        flex: none;
        padding: 0.75rem;

        .input {
            font-family: inherit;
        }
    }
    .search-status {
        padding: 0.25rem 1rem 1.25rem;
        overflow-wrap: anywhere;

        p + p {
            color: var(--color-text-muted);
            font-size: var(--text-sm);
        }
    }
    .search-results {
        overflow-y: auto;
        overscroll-behavior: contain;
        padding: 0 0.75rem 0.5rem;
        border-top: 1px solid var(--color-border-subtle);
        scrollbar-width: thin;
    }
    .search-group {
        padding: 0.75rem 0.5rem 0.25rem;
        color: var(--color-text-muted);
        font-size: 0.8rem;
        letter-spacing: 0.08em;
        text-transform: uppercase;
    }
    .search-result {
        display: block;
        padding: 0.5rem 0.75rem;
        border-radius: 0.5rem;
        color: inherit;
        // Room for the group's title above the first one
        scroll-margin-top: 2.5rem;

        > span {
            display: block;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }
        .search-result-text {
            color: var(--color-text-muted);
            font-size: var(--text-xs);
        }
        mark {
            background: none;
            color: var(--color-link-text);
            font-weight: 700;
        }
        &.is-active {
            background: var(--color-brand);
            // seen in high contrast, where the background is gone
            outline: 2px solid transparent;
            outline-offset: -2px;

            &,
            .search-result-text,
            mark {
                color: #fff;
            }
            mark {
                text-decoration: underline;
                text-underline-offset: 0.2em;
            }
        }
    }
    .search-keys {
        display: flex;
        flex: none;
        flex-wrap: wrap;
        gap: 0.25rem 1.25rem;
        padding: 0.625rem 1.25rem;
        border-top: 1px solid var(--color-border-subtle);
        color: var(--color-text-muted);
        font-size: var(--text-xs);
    }
    kbd {
        display: inline-block;
        min-width: 1.5rem;
        padding: 0.0625rem 0.375rem;
        border: 1px solid var(--color-border);
        border-radius: 0.25rem;
        background: var(--color-bg-subtle);
        color: var(--color-text);
        text-align: center;
    }
}
</style>
