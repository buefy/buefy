<script>
export default {
    data() {
        return { byMail: true }
    },
}
</script>

<template>
    <section class="section">
        <h1 class="title">News from the club</h1>
        <p class="block">
            Read the <a href="#games" @click.prevent>games of May</a>.
        </p>
        <b-field>
            <b-switch v-model="byMail">Send me the news</b-switch>
        </b-field>
        <b-button type="is-primary">Save</b-button>
    </section>
</template>

<style>
:root {
    --bulma-primary-h: 256deg;
    --bulma-primary-s: 60%;
    --bulma-primary-l: 59%;
    --bulma-primary-invert-l: 100%;

    --bulma-link-h: var(--bulma-primary-h);
    --bulma-link-s: var(--bulma-primary-s);
    --bulma-link-l: var(--bulma-primary-l);
    --bulma-link-invert-l: 100%;
}
</style>
