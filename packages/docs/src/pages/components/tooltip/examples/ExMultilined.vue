<template>
    <section>
        <div class="b-tooltips is-flex is-flex-direction-column is-align-items-center">
            <b-tooltip
                label="Tooltip multilined, probably because it's too long for a casual tooltip"
                position="is-top"
                multilined>
                <b-button label="Multiline (default)" type="is-dark" />
            </b-tooltip>

            <b-tooltip
                label="It's not brief, but it's also not long"
                position="is-top"
                size="is-small"
                multilined>
                <b-button label="Multiline (small)" type="is-dark" />
            </b-tooltip>

            <b-tooltip
                label="Tooltip large multilined, because it's too long to be on a medium size. Did I tell you it's really long? Yes, it is — I assure you!"
                position="is-bottom"
                size="is-large"
                multilined>
                <b-button label="Multiline (large)" type="is-dark" />
            </b-tooltip>
        </div>
    </section>
</template>

<script setup lang="ts">
import { BButton, BTooltip } from 'buefy'
</script>

<style lang="scss" scoped>
.b-tooltips {
    .b-tooltip:not(:last-child) {
        margin-right: 0.5em;
    }
    .b-tooltip {
        margin-bottom: 0.5em;
    }
}
</style>
