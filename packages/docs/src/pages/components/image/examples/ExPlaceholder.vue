<template>
    <section>
        <b-image
            src="https://picsum.photos/id/1074/800/400"
            alt="The face of a lioness"
            placeholder="/static/img/icons/favicon-32x32.png"
            ratio="2by1"></b-image>
        <br />
        <b-image
            src="https://picsum.photos/id/237/800/400"
            alt="A black puppy on a wooden floor"
            placeholder="https://picsum.photos/id/237/200/100?blur=10"
            ratio="2by1"></b-image>
        <br />
        <b-image
            src="https://picsum.photos/id/1062/800/400"
            alt="A pug in a blanket on a bed"
            ratio="2by1">
            <template #placeholder>
                <b-skeleton height="100%"></b-skeleton>
            </template>
        </b-image>
    </section>
</template>

<script setup lang="ts">
import { BImage, BSkeleton } from 'buefy'
</script>

<style scoped>
/* >>> and /deep/ are deprecated on Vue 3.
 * https://github.com/vuejs/rfcs/blob/master/active-rfcs/0023-scoped-styles-changes.md
 */
::v-deep(.b-skeleton) {
    height: 100%;
    position: absolute;
    top: 0;
}
</style>
