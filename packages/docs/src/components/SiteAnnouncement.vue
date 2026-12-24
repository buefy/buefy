<template>
    <section v-if="isVisible" class="site-announcement" aria-label="Announcement">
        <div class="container">
            <div class="site-announcement-content">
                <p>
                    <strong>{{ announcement.title }}</strong> {{ announcement.description }}
                </p>
                <a
                    class="button is-small is-primary"
                    :href="announcement.url"
                    target="_blank"
                    rel="noopener noreferrer">
                    <span>
                        {{ announcement.actionLabel }}
                        <span class="is-sr-only">(opens in a new tab)</span>
                    </span>
                    <b-icon icon="open-in-new" size="is-small" />
                </a>
            </div>
            <button
                type="button"
                class="site-announcement-dismiss"
                :aria-label="announcement.dismissLabel"
                @click="onDismiss">
                <b-icon icon="close" />
            </button>
        </div>
    </section>
</template>

<script setup lang="ts">
import { BIcon } from 'buefy'

import { useAnnouncement } from '@/composables/useAnnouncement'

const { announcement, isVisible, dismiss } = useAnnouncement()

function onDismiss() {
    dismiss()
    // The button is about to disappear, so move keyboard focus to what follows it
    document.querySelector<HTMLElement>('.docs-navbar a')?.focus({ preventScroll: true })
}
</script>
