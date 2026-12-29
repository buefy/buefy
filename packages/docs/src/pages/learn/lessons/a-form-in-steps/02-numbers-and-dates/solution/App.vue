<script setup lang="ts">
import { computed, reactive } from 'vue'
import {
    BDatepicker,
    BField,
    BInput,
    BNumberinput,
    BRadio,
    BSwitch,
} from 'buefy'

const booking = reactive({
    ticket: 'full',
    seats: 1 as number | null,
    day: null as Date | null,
    name: '',
    email: '',
    parking: false,
    plate: '',
})

const today = new Date()
today.setHours(0, 0, 0, 0)

// The day as text, because JSON would turn it into UTC
const data = computed(() => ({
    ...booking,
    day: booking.day?.toDateString(),
}))

const isPast = computed(() => booking.day !== null && booking.day < today)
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
            <b-field label="Seats">
                <b-numberinput
                    v-model="booking.seats"
                    :min="1"
                    :max="5"
                    controls-position="compact"
                    aria-minus-label="Fewer seats"
                    aria-plus-label="More seats" />
            </b-field>
            <b-field
                label="Day (required)"
                :type="isPast ? 'is-danger' : ''"
                :message="isPast ? 'Choose today or a later day.' : ''">
                <b-datepicker
                    v-model="booking.day"
                    :min-date="today"
                    editable
                    icon="calendar"
                    :placeholder="today.toLocaleDateString()"
                    aria-previous-label="Previous month"
                    aria-next-label="Next month" />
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
        <pre>{{ data }}</pre>
    </section>
</template>
