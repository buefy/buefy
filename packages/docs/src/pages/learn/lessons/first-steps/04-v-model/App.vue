<script setup lang="ts">
import { ref } from 'vue'
import { BButton, BTag, BTaglist } from 'buefy'

const isSending = ref(false)

const allTopics = ['Text', 'Examples', 'Pictures']
const topics = ref(allTopics)

function remove(topic: string) {
    topics.value = topics.value.filter((other) => other !== topic)
}

function startOver() {
    topics.value = allTopics
}

function send() {
    if (isSending.value) return

    isSending.value = true
    // Your request to the server goes here.
    // This only waits two seconds.
    setTimeout(() => {
        isSending.value = false
    }, 2000)
}
</script>

<template>
    <section class="section">
        <h1 class="title">Was this page helpful?</h1>

        <p class="mb-2">Your feedback is about:</p>
        <b-taglist>
            <b-tag
                v-for="topic in topics"
                :key="topic"
                closable
                :aria-close-label="`Remove ${topic}`"
                @close="remove(topic)">
                {{ topic }}
            </b-tag>
        </b-taglist>

        <div class="buttons">
            <b-button
                type="is-primary"
                icon-left="send"
                rounded
                :loading="isSending"
                @click="send">
                Send feedback
            </b-button>
            <b-button :disabled="isSending" @click="startOver">
                Start over
            </b-button>
        </div>
    </section>
</template>
