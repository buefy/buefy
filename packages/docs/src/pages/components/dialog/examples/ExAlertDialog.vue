<template>
    <section>
        <div class="buttons">
            <b-button
                label="Launch alert (default)"
                type="is-primary"
                size="is-medium"
                @click="alert" />

            <b-button
                label="Launch alert (custom)"
                type="is-primary"
                size="is-medium"
                @click="alertCustom" />

            <b-button
                label="Launch alert (custom)"
                type="is-danger"
                size="is-medium"
                @click="alertCustomError" />
        </div>
    </section>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { BButton } from 'buefy'

export default defineComponent({
    components: { BButton },
    methods: {
        alert() {
            this.$buefy.dialog.alert({
                message: 'Everything looks fine!',
                ariaRole: 'alertdialog',
                ariaModal: true,
            })
        },
        alertCustom() {
            this.$buefy.dialog.alert({
                title: 'Title Alert',
                message: 'I have a title, a custom button and <b>HTML</b>!',
                confirmText: 'Cool!',
                ariaRole: 'alertdialog',
                ariaModal: true,
            })
        },
        alertCustomError() {
            this.$buefy.dialog.alert({
                title: 'Error',
                message: "Something's not good but I have a custom <b>icon</b> and <b>type</b>",
                type: 'is-danger',
                hasIcon: true,
                icon: 'times-circle',
                iconPack: 'fa',
                ariaRole: 'alertdialog',
                ariaLabel: 'Error',
                ariaModal: true,
            })
        },
    },
})
</script>
