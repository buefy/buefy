<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import {
    BButton,
    BDatepicker,
    BField,
    BIcon,
    BInput,
    BNumberinput,
    BRadio,
    BStepItem,
    BSteps,
    BSwitch,
    BTag,
    BTaginput,
    BUpload,
} from 'buefy'

const booking = reactive({
    ticket: 'full',
    seats: 1 as number | null,
    day: null as Date | null,
    name: '',
    email: '',
    parking: false,
    plate: '',
    food: [] as string[],
    photo: null as File | null,
})

const today = new Date()
today.setHours(0, 0, 0, 0)

// The day as text, because JSON would turn it into UTC
const data = computed(() => ({
    ...booking,
    day: booking.day?.toDateString(),
    photo: booking.photo?.name,
}))

const isPast = computed(() => booking.day !== null && booking.day < today)

const photoControl = ref<{ focus(): void }>()
const photoError = ref('')

function removePhoto() {
    booking.photo = null
    photoControl.value?.focus()
}

const stepNames = ['Ticket', 'Details', 'Extras']
const step = ref(0)
const heading = ref<HTMLElement>()

function focusHeading() {
    heading.value?.focus()
}
watch(step, focusHeading, { flush: 'post' })
</script>

<template>
    <section class="section">
        <h1 class="title">Book the workshop</h1>

        <form @submit.prevent>
            <h2 ref="heading" class="subtitle" tabindex="-1">
                Step {{ step + 1 }} of 3: {{ stepNames[step] }}
            </h2>
            <b-steps v-model="step" mobile-mode="compact">
                <b-step-item step="1" label="Ticket">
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
                </b-step-item>
                <b-step-item step="2" label="Details">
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
                </b-step-item>
                <b-step-item step="3" label="Extras">
                    <b-field
                        label="Food I can't eat"
                        message="Press Enter after each. Five at most.">
                        <b-taginput
                            v-model="booking.food"
                            :before-adding="() => booking.food.length < 5"
                            aria-close-label="Remove" />
                    </b-field>
                    <b-field
                        label="Photo for your badge"
                        :type="photoError ? 'is-danger' : ''"
                        :message="photoError">
                        <div class="file">
                            <b-upload
                                ref="photoControl"
                                v-model="booking.photo"
                                accept="image/*"
                                class="file-label"
                                @change="photoError = ''"
                                @invalid="photoError = 'Choose a picture.'">
                                <span class="file-cta">
                                    <b-icon class="file-icon" icon="upload" />
                                    <span>Choose a photo</span>
                                </span>
                            </b-upload>
                        </div>
                    </b-field>
                    <b-tag
                        v-if="booking.photo"
                        size="is-medium"
                        closable
                        aria-close-label="Remove the photo"
                        @close="removePhoto">
                        {{ booking.photo.name }}
                    </b-tag>
                </b-step-item>

                <template #navigation="{ previous, next }">
                    <div class="buttons">
                        <b-button
                            :disabled="previous.disabled"
                            @click="previous.action">
                            Back
                        </b-button>
                        <b-button
                            type="is-primary"
                            :disabled="next.disabled"
                            @click="next.action">
                            Next
                        </b-button>
                    </div>
                </template>
            </b-steps>
        </form>

        <h2 class="subtitle mt-5">Booking data</h2>
        <pre>{{ data }}</pre>
    </section>
</template>
