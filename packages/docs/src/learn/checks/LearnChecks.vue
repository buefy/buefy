<template>
    <h2 id="learn-checks">Check that it works</h2>
    <p>Try each one in the result, then tick it.</p>
    <!-- Safari doesn't tell screen readers about a list without bullets unless it has the role -->
    <ul class="learn-checks" role="list" aria-labelledby="learn-checks">
        <slot />
    </ul>
    <!-- Always there, because screen readers only announce what appears inside of it -->
    <div role="status">
        <b-notification
            v-if="isDone"
            class="learn-done"
            type="is-success is-light"
            :closable="false">
            <template v-if="lesson?.isEnd">
                <p><strong>Track done.</strong> You built {{ lesson.builds }}.</p>
                <div class="buttons">
                    <b-button
                        tag="router-link"
                        :to="{ name: 'learn/certificate', query: { track: lesson.trackId } }"
                        type="is-success"
                        icon-left="card-account-details-star-outline"
                        label="Get your certificate" />
                    <b-button
                        v-if="lesson.isAllDone"
                        tag="router-link"
                        :to="{ name: 'learn/certificate', query: { track: 'all' } }"
                        label="Certificate for all of Learn" />
                    <b-button tag="router-link" :to="{ name: 'learn' }" label="All tracks" />
                    <OpenInStackBlitz :title="lesson.title" :get-files="lesson.getFiles" />
                    <b-button
                        tag="router-link"
                        :to="{ name: 'playground' }"
                        label="Open the Playground" />
                </div>
            </template>
            <template v-else>
                <p><strong>Lesson done.</strong></p>
                <b-button
                    v-if="lesson?.next"
                    tag="router-link"
                    :to="{ name: lesson.next.page }"
                    type="is-success"
                    :label="`Next: ${lesson.next.title}`" />
            </template>
        </b-notification>
    </div>
</template>

<script setup lang="ts">
import { computed, inject, provide, shallowReactive, watch } from 'vue'
import type { Ref } from 'vue'
import { BButton, BNotification } from 'buefy'

import OpenInStackBlitz from '../OpenInStackBlitz.vue'
import { CHECKS, LESSON } from './lesson'

/**
 * The end of a lesson's task: what the reader tries in the preview, one `LearnCheck` each. The
 * lesson is done when all are ticked. No machine decides it, because there is more than one way
 * to write code that works.
 */
const lesson = inject(LESSON, null)
const checks = shallowReactive<Ref<boolean>[]>([])
provide(CHECKS, checks)

const isDone = computed(() => checks.length > 0 && checks.every((check) => check.value))
watch(isDone, (isNowDone) => {
    if (isNowDone) lesson?.finish()
})
</script>

<style scoped>
.learn-checks {
    margin: 0 0 1rem;
    list-style: none;
}
.learn-done :deep(.media-content) {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem 1rem;
}
.learn-done p {
    flex: 1;
    min-width: 12rem;
    margin: 0;
}
.learn-done .buttons {
    margin: 0;
}
</style>
