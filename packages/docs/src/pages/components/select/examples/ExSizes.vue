<template>
    <section>
        <b-field>
            <b-select placeholder="Small" aria-label="Character" size="is-small" expanded>
                <option value="flint">Flint</option>
                <option value="silver">Silver</option>
            </b-select>
        </b-field>

        <b-field>
            <b-select placeholder="Default" aria-label="Character" expanded>
                <option value="flint">Flint</option>
                <option value="silver">Silver</option>
            </b-select>
        </b-field>

        <b-field>
            <b-select placeholder="Medium" aria-label="Character" size="is-medium" expanded>
                <option value="flint">Flint</option>
                <option value="silver">Silver</option>
            </b-select>
        </b-field>

        <b-field>
            <b-select placeholder="Large" aria-label="Character" size="is-large" expanded>
                <option value="flint">Flint</option>
                <option value="silver">Silver</option>
            </b-select>
        </b-field>
    </section>
</template>

<script setup lang="ts">
import { BField, BSelect } from 'buefy'
</script>
