<script setup lang="ts">
import { BButton, useToast } from 'buefy'

const props = defineProps<{ name: string }>()

const toast = useToast()

function greet() {
    toast.open({ message: [`Nice to meet you, ${props.name || 'you'}`] })
}
</script>

<template>
    <b-button type="is-primary" icon-left="hand-wave" @click="greet">
        Say hello
    </b-button>
</template>
