<template>
    <button
        type="button"
        class="sidebar-search-button"
        aria-haspopup="dialog"
        :aria-keyshortcuts="isMacOS ? 'Meta+K' : 'Control+K'"
        @click="open">
        <span class="sidebar-menu-text">
            <b-icon icon="magnify" aria-hidden="true" style="vertical-align: middle" />
            Search
        </span>
        <b-tag type="is-primary is-light is-hidden-touch" aria-hidden="true">
            {{ isMacOS ? '⌘' : 'Ctrl' }} K
        </b-tag>
    </button>
</template>

<script setup lang="ts">
import { BIcon, BTag } from 'buefy'

import { isMacOS, useSearch } from '@/composables/useSearch'

const { open } = useSearch()
</script>

<style lang="scss">
.sidebar-search-button {
    cursor: pointer;
    display: flex;
    width: 100%;
    margin-bottom: 1em;
    text-align: left;

    .sidebar-menu-text {
        flex-grow: 1;
    }
}
</style>
