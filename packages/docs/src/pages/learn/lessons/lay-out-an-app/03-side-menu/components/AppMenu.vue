<script setup lang="ts">
defineProps<{ page: string }>()
defineEmits<{ (event: 'choose', page: string): void }>()

const pages = ['All throwbacks', 'Favorites', 'Archive']
</script>

<template>
    <nav aria-label="Pages">
        <a
            v-for="name in pages"
            :key="name"
            href="#"
            class="mr-3"
            @click.prevent="$emit('choose', name)">
            {{ name }}
        </a>
    </nav>
</template>
