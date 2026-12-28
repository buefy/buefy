<script setup lang="ts">
import { ref } from 'vue'

import ThrowbackTable from './components/ThrowbackTable.vue'
import { throwbacks } from './data'

const records = ref(throwbacks)
</script>

<template>
    <section class="section">
        <h1 class="title">Throwbacks</h1>

        <throwback-table :records="records" />
    </section>
</template>
