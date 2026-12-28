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
/*
The old main.scss:

$primary: #7957d5;
$link: $primary;
*/
</style>
