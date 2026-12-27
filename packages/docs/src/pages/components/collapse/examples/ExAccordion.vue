<template>
    <section>
        <b-collapse
            class="card"
            animation="slide"
            v-for="(collapse, index) of collapses"
            :key="index"
            :model-value="isOpen == index"
            @open="isOpen = index"
            :aria-id="'contentIdForA11y5-' + index">
            <template #trigger="props">
                <button
                    type="button"
                    class="card-header card-header-button"
                    :aria-controls="'contentIdForA11y5-' + index"
                    :aria-expanded="props.open">
                    <span class="card-header-title">
                        {{ collapse.title }}
                    </span>
                    <span class="card-header-icon">
                        <b-icon :icon="props.open ? 'menu-down' : 'menu-up'"> </b-icon>
                    </span>
                </button>
            </template>
            <div class="card-content">
                <div class="content">
                    {{ collapse.text }}
                </div>
            </div>
        </b-collapse>
    </section>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { BCollapse, BIcon } from 'buefy'

export default defineComponent({
    components: {
        BCollapse,
        BIcon,
    },
    data() {
        return {
            isOpen: 0,
            collapses: [
                {
                    title: 'Title 1',
                    text: 'Text 1',
                },
                {
                    title: 'Title 2',
                    text: 'Text 2',
                },
                {
                    title: 'Title 3',
                    text: 'Text 3',
                },
            ],
        }
    },
})
</script>

<style scoped>
.card-header-button {
    width: 100%;
    padding: 0;
    border: 0;
    background: transparent;
    font: inherit;
    text-align: start;
    cursor: pointer;
}
</style>
