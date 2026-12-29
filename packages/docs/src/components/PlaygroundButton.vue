<template>
    <b-button
        class="px-2 py-1"
        label="Playground"
        :aria-label="title ? `Open “${title}” in the Playground` : 'Open in the Playground'"
        type="is-text"
        size="is-small"
        @click="open" />
</template>

<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router'
import { BButton, useToast } from 'buefy'

import { stripHtmlTags } from '@/utils'

/**
 * Opens the code of an example in the Playground. A button and not a link, because the code
 * travels in the storage of this tab, which a link in a new tab wouldn't have.
 */
const props = defineProps<{ code: string; title?: string }>()

const route = useRoute()
const router = useRouter()
const toast = useToast()

async function open() {
    const example = props.title ? `the example “${props.title}”` : 'an example'
    const page = stripHtmlTags(route.meta.title)
    try {
        // Only now, because most visits need none of it
        const { handOverExample, NOT_STORED } = await import('@/learn/handOver')
        if (!handOverExample(props.code, `${example} from the page “${page}”`)) {
            toast.open({ message: NOT_STORED, type: 'is-danger' })
            return
        }
    } catch {
        toast.open({
            message: 'The Playground could not be loaded. Reload this page and try again.',
            type: 'is-danger',
        })
        return
    }
    void router.push({ name: 'playground' })
}
</script>
