<script setup lang="ts">
import ThrowbackTable from './components/ThrowbackTable.vue'
import { throwbacks } from './data'
</script>

<template>
    <section class="section">
        <h1 class="title">Throwbacks</h1>

        <throwback-table :records="throwbacks" />
    </section>
</template>
