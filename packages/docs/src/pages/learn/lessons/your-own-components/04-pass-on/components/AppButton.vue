<script setup lang="ts">
import { BButton } from 'buefy'

withDefaults(defineProps<{ kind?: 'main' | 'quiet' | 'danger' }>(), {
    kind: 'main',
})

const looks = {
    main: { type: 'is-primary' },
    quiet: { type: 'is-primary', outlined: true },
    danger: { type: 'is-danger' },
}
</script>

<template>
    <b-button v-bind="looks[kind]" rounded>
        <slot />
    </b-button>
</template>
