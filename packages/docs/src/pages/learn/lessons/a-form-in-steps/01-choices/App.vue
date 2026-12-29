<script setup lang="ts">
import { reactive } from 'vue'
import { BCheckbox, BField, BInput, BSelect } from 'buefy'

const booking = reactive({
    ticket: 'full',
    name: '',
    email: '',
    parking: false,
})
</script>

<template>
    <section class="section">
        <h1 class="title">Book the workshop</h1>

        <form @submit.prevent>
            <b-field label="Ticket">
                <b-select v-model="booking.ticket">
                    <option value="full">Full price</option>
                    <option value="student">Student</option>
                    <option value="online">Online</option>
                </b-select>
            </b-field>

            <b-field label="Name (required)">
                <b-input v-model="booking.name" autocomplete="name" />
            </b-field>
            <b-field label="Email (required)">
                <b-input
                    v-model="booking.email"
                    autocomplete="email"
                    type="email" />
            </b-field>
            <b-field>
                <b-checkbox v-model="booking.parking">
                    I need a parking space
                </b-checkbox>
            </b-field>
        </form>

        <h2 class="subtitle mt-5">Booking data</h2>
        <pre>{{ booking }}</pre>
    </section>
</template>
