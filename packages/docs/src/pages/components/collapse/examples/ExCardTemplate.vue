<template>
    <section>
        <b-collapse class="card" animation="slide" aria-id="contentIdForA11y3">
            <template #trigger="props">
                <button
                    type="button"
                    class="card-header card-header-button"
                    aria-controls="contentIdForA11y3"
                    :aria-expanded="props.open">
                    <span class="card-header-title">Component</span>
                    <span class="card-header-icon">
                        <b-icon :icon="props.open ? 'menu-down' : 'menu-up'"> </b-icon>
                    </span>
                </button>
            </template>

            <div class="card-content">
                <div class="content">
                    Lorem ipsum dolor sit amet, consectetur adipiscing elit. Phasellus nec iaculis
                    mauris.
                    <a>#buefy</a>.
                </div>
            </div>
            <footer class="card-footer">
                <a class="card-footer-item">Save</a>
                <a class="card-footer-item">Edit</a>
                <a class="card-footer-item">Delete</a>
            </footer>
        </b-collapse>
    </section>
</template>

<script setup lang="ts">
import { BCollapse, BIcon } from 'buefy'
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
