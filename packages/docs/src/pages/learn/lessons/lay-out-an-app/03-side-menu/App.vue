<script setup lang="ts">
import AppNavbar from './components/AppNavbar.vue'
import ThrowbackTable from './components/ThrowbackTable.vue'
</script>

<template>
    <AppNavbar />
    <main class="section">
        <h1 class="title">All throwbacks</h1>
        <ThrowbackTable />
    </main>
</template>
