<template>
    <code v-if="inline">{{ command }}</code>
    <div v-else class="install-command">
        <PackageManagerPicker />
        <CodeView :code="command" lang="bash" expanded />
        <InstalledVersion v-if="versionNote" />
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import CodeView from '@/components/CodeView.vue'
import InstalledVersion from '@/components/InstalledVersion.vue'
import PackageManagerPicker from '@/components/PackageManagerPicker.vue'
import { usePackageManager } from '@/composables/usePackageManager'

/** Commands for the package manager that the visitor chose, with the buttons to choose it. */
const props = defineProps<{
    /** The commands for npm, one per line. */
    code: string
    /** Only the command, for the middle of a sentence. */
    inline?: boolean
    /** Says so when the command installs another version than the docs describe. */
    versionNote?: boolean
}>()

const { commandFor } = usePackageManager()
const command = computed(() => commandFor(props.code.trim()))
</script>

<style lang="scss">
.install-command {
    margin-bottom: 1.5rem;

    .codeview {
        margin-block: 0.5rem 0;
    }
}
</style>
