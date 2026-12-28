<template>
    <li>
        <a :href="href" :aria-current="isCurrent ? 'true' : undefined">
            <b-icon
                class="version-menu-check"
                :icon="isCurrent ? 'check' : ''"
                size="is-small"
                aria-hidden="true" />
            <span class="version-menu-name">{{ name }}</span>
            <span v-for="tag in tags" :key="tag" class="tag is-rounded">{{ tag }}</span>
            <span v-if="note" class="version-menu-note">{{ note }}</span>
        </a>
    </li>
</template>

<script setup lang="ts">
import { BIcon } from 'buefy'

/** One version in the version menu. `VersionMenu.vue` has its styles. */
defineProps<{
    id: string
    name: string
    href: string
    tags: string[]
    note: string
    isCurrent: boolean
}>()
</script>
