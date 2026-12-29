<script setup lang="ts">
import { BMenu, BMenuItem, BMenuList } from 'buefy'

defineProps<{ page: string }>()
defineEmits<{ (event: 'choose', page: string): void }>()

const pages = ['All throwbacks', 'Favorites', 'Archive']
</script>

<template>
    <nav aria-label="Pages">
        <b-menu>
            <b-menu-list label="Pages">
                <b-menu-item
                    v-for="name in pages"
                    :key="name"
                    href="#"
                    :label="name"
                    :model-value="name === page"
                    :aria-current="name === page ? 'page' : undefined"
                    @click.prevent="$emit('choose', name)" />
            </b-menu-list>
        </b-menu>
    </nav>
</template>
