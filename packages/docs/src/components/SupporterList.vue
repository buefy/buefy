<template>
    <ul class="supporter-list" :class="`is-${variant}`" role="list">
        <li v-for="supporter in supporters" :key="supporter.url ?? supporter.name">
            <component
                :is="supporter.url ? 'a' : 'span'"
                class="supporter"
                v-bind="supporter.url ? { href: supporter.url, target: '_blank', rel } : {}">
                <img
                    v-if="supporter.image"
                    class="supporter-image"
                    :src="supporter.image"
                    alt=""
                    loading="lazy" />
                <span v-else class="supporter-image" aria-hidden="true">
                    {{ initials(supporter.name) }}
                </span>
                <span class="supporter-name">{{ supporter.name }}</span>
            </component>
        </li>
    </ul>
</template>

<script setup lang="ts">
import type { Supporter } from '@/supporters/types'

defineProps<{
    supporters: Supporter[]
    variant: 'sponsors' | 'backers' | 'names'
}>()

const rel = 'noopener noreferrer'

function initials(name: string): string {
    const words = name.split(/\s+/)
    return [words[0], words.length > 1 ? words[words.length - 1] : '']
        .map((word) => [...word][0] ?? '')
        .join('')
        .toUpperCase()
}
</script>
