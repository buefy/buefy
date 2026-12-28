<template>
    <b-button
        icon-right="open-in-new"
        aria-label="Open in StackBlitz (opens in a new tab)"
        @pointerenter="prepareStackBlitz"
        @focus="prepareStackBlitz"
        @click="open(getFiles(), title)">
        Open in StackBlitz
    </b-button>
</template>

<script setup lang="ts">
import { BButton } from 'buefy'

import { prepareStackBlitz } from './openInStackBlitz'
import type { Project } from './project'
import { useStackBlitz } from './useStackBlitz'

/** Takes the reader's files to an online editor, as a project with all that it needs. */
defineProps<{
    /** Title of the project. */
    title: string
    getFiles: () => Project
}>()

const open = useStackBlitz()
</script>
