<script setup lang="ts">
import { ref } from 'vue'
import {
    BButton,
    BField,
    BInput,
    BMessage,
    BRate,
    BSwitch,
    BTag,
    BTaglist,
} from 'buefy'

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
    isSent.value = false
}

const isSent = ref(false)

function send() {
    if (isSending.value) return

    isSending.value = true
    isSent.value = false
    // Your request to the server goes here.
    // This only waits two seconds.
    setTimeout(() => {
        isSending.value = false
        isSent.value = true
    }, 2000)
}
</script>

<template>
    <section class="section">
        <div class="card">
            <header class="card-header">
                <h1 class="card-header-title">Was this page helpful?</h1>
            </header>
            <div class="card-content">
                <div class="columns">
                    <div class="column">
                        <b-rate v-model="stars" aria-label="Stars" show-score />
                    </div>
                    <div class="column">
                        <b-switch v-model="withName">Add my name</b-switch>
                    </div>
                </div>
                <b-field>
                    <template #label>
                        Comment <b-tag>optional</b-tag>
                    </template>
                    <b-input
                        v-model="comment"
                        type="textarea"
                        maxlength="200" />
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

                <div class="buttons is-right">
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

                <div class="mt-5" role="status">
                    <b-message
                        v-if="isSent"
                        type="is-success"
                        :closable="false">
                        <template #header>Thank you!</template>
                        You gave {{ stars }} of 5 stars.
                    </b-message>
                </div>
            </div>
        </div>
    </section>
</template>
