<script setup lang="ts">
import { ref } from 'vue'
import { BButton, BField, BInput, BRate, BSwitch, BTag, BTaglist } from 'buefy'

const isSending = ref(false)

const allTopics = ['Text', 'Examples', 'Pictures']
const topics = ref(allTopics)

function remove(topic: string) {
    topics.value = topics.value.filter((other) => other !== topic)
}

const stars = ref(0)
const withName = ref(false)
const comment = ref('')

function startOver() {
    topics.value = allTopics
    stars.value = 0
    withName.value = false
    comment.value = ''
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

        <b-field>
            <b-rate v-model="stars" aria-label="Stars" show-score />
        </b-field>
        <b-field>
            <b-switch v-model="withName">Add my name</b-switch>
        </b-field>
        <b-field label="Comment">
            <b-input v-model="comment" type="textarea" maxlength="200" />
        </b-field>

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

        <h2 class="subtitle mt-5">Feedback data</h2>
        <pre>{{ { stars, withName, comment, topics } }}</pre>
    </section>
</template>
