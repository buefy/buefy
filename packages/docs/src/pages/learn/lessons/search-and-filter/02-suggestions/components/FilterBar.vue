<script setup lang="ts">
import { BField, BInput } from 'buefy'

const search = defineModel<string>('search', { required: true })
</script>

<template>
    <div>
        <div class="columns">
            <b-field class="column" label="Title">
                <b-input v-model="search" type="search" icon="magnify" />
            </b-field>
        </div>
    </div>
</template>
