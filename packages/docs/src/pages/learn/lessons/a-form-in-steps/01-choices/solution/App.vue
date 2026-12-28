<script setup lang="ts">
import { reactive } from 'vue'
import { BField, BInput, BRadio, BSwitch } from 'buefy'

const booking = reactive({
    ticket: 'full',
    name: '',
    email: '',
    parking: false,
    plate: '',
})
</script>

<template>
    <section class="section">
        <h1 class="title">Book the workshop</h1>

        <form @submit.prevent>
            <b-field label="Ticket">
                <div class="radios">
                    <b-radio
                        v-model="booking.ticket"
                        name="ticket"
                        native-value="full">
                        Full price
                    </b-radio>
                    <b-radio
                        v-model="booking.ticket"
                        name="ticket"
                        native-value="student">
                        Student
                    </b-radio>
                    <b-radio
                        v-model="booking.ticket"
                        name="ticket"
                        native-value="online">
                        Online
                    </b-radio>
                </div>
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
                <b-switch v-model="booking.parking">
                    I need a parking space
                </b-switch>
            </b-field>
            <b-field v-if="booking.parking" label="License plate">
                <b-input v-model="booking.plate" />
            </b-field>
        </form>

        <h2 class="subtitle mt-5">Booking data</h2>
        <pre>{{ booking }}</pre>
    </section>
</template>
