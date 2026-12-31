<template>
    <section>
        <div class="avatars">
            <b-badge type="is-danger" rounded>
                <b-image
                    class="avatar"
                    src="https://picsum.photos/id/64/128/128"
                    alt="Ada"
                    ratio="1by1"
                    rounded />
                <template #badge>3<span class="is-sr-only"> unread messages</span></template>
            </b-badge>

            <!-- A dot has no text, so the image says it -->
            <b-badge type="is-success" position="is-bottom-right" dot>
                <b-image
                    class="avatar"
                    src="https://picsum.photos/id/1027/128/128"
                    alt="Grace, online"
                    ratio="1by1"
                    rounded />
            </b-badge>
        </div>
    </section>
</template>

<script setup lang="ts">
import { BBadge, BImage } from 'buefy'
</script>

<style scoped>
.avatars {
    display: flex;
    gap: 2em;
}

.avatar {
    width: 4rem;
}

/* The dot sits on the round edge, not on the corner of the square */
.avatars :deep(.b-badge-badge.is-bottom-right) {
    right: 0.6rem;
    bottom: 0.6rem;
}
</style>
