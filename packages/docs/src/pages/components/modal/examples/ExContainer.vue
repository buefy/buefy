<template>
    <section>
        <div class="layout">
            <div class="side p-4">Sidebar</div>
            <div id="modal-container">
                <div class="scroll-area p-4">
                    <b-button
                        class="mb-4"
                        label="Open over this part"
                        type="is-primary"
                        @click="open" />
                    <p v-for="n in 10" :key="n">This part scrolls. The sidebar stays usable.</p>
                </div>
            </div>
        </div>
    </section>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { BButton } from 'buefy'

export default defineComponent({
    components: { BButton },
    methods: {
        open() {
            this.$buefy.modal.open({
                container: '#modal-container',
                content: '<div class="box">This modal covers only one part.</div>',
                width: 320,
            })
        },
    },
})
</script>

<style scoped>
.layout {
    display: flex;
    height: 300px;
}

.side {
    background: var(--bulma-scheme-main-ter);
}

#modal-container {
    flex: 1;
    /* the modal covers this element */
    position: relative;
}

.scroll-area {
    height: 100%;
    /* not on the container, because the modal would scroll too */
    overflow: auto;
}
</style>
