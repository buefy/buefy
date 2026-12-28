<template>
    <section class="quick-install-section">
        <div class="container has-text-centered">
            <h2 class="section-title">Get started in seconds</h2>
            <p class="section-sub">Choose your package manager for all commands on this site</p>
            <PackageManagerPicker class="mb-4" />
            <div class="code-block">
                <pre><code>{{ command }}</code></pre>
                <CopyButton :text="command" />
            </div>
        </div>
    </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import CopyButton from '@/components/CopyButton.vue'
import PackageManagerPicker from '@/components/PackageManagerPicker.vue'
import { usePackageManager } from '@/composables/usePackageManager'

const { commandFor } = usePackageManager()
const command = computed(() => commandFor('npm install buefy'))
</script>
