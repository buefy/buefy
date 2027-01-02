<script setup lang="ts">
import { BProgress, BProgressBar } from 'buefy'
</script>

<template>
    <section>
        <b-progress format="percent" :max="80">
            <template #bar>
                <b-progress-bar :value="10" aria-label="Documents" show-value></b-progress-bar>
                <b-progress-bar
                    :value="20"
                    aria-label="Photos"
                    type="is-primary"
                    show-value></b-progress-bar>
                <b-progress-bar
                    :value="30"
                    aria-label="Videos"
                    type="is-warning"
                    show-value></b-progress-bar>
            </template>
        </b-progress>
        <b-progress size="is-medium" type="is-success" show-value>
            <template #bar>
                <b-progress-bar :value="10" aria-label="Documents"></b-progress-bar>
                <b-progress-bar :value="20" aria-label="Photos" type="is-primary"></b-progress-bar>
                <b-progress-bar :value="30" aria-label="Videos" type="is-warning"
                    >Wow!</b-progress-bar
                >
            </template>
        </b-progress>
        <b-progress :rounded="false" size="is-large">
            <template #bar>
                <b-progress-bar :value="10" aria-label="Documents" show-value></b-progress-bar>
                <b-progress-bar
                    :value="20"
                    aria-label="Photos"
                    type="is-primary"
                    show-value></b-progress-bar>
                <b-progress-bar :value="30" aria-label="Videos" type="is-warning"></b-progress-bar>
            </template>
        </b-progress>
    </section>
</template>
