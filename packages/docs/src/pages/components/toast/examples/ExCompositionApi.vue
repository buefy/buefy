<template>
    <section>
        <div class="buttons">
            <b-button label="Launch toast (default)" size="is-medium" @click="launch" />
        </div>
    </section>
</template>
<script setup lang="ts">
import { BButton, useToast } from 'buefy'

const Toast = useToast()

function launch() {
    Toast.open('Something happened')
}
</script>
