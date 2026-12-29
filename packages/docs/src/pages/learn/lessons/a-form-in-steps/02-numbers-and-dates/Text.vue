<template>
    <div class="content">
        <p>
            The form doesn't ask how many seats you want, or on which day. In plain text fields,
            people would answer “two” and “next Friday”, and your server would have to make sense of
            that.
        </p>
        <p>A number field and a calendar give you a real number and a real date.</p>

        <h2>Your task</h2>
        <p>Ask for one to five seats, and for a day that is not over.</p>
        <ol>
            <li>
                <p>
                    Import <code>computed</code> from <code>'vue'</code>, and
                    <code>BDatepicker</code> and <code>BNumberinput</code> from
                    <code>'buefy'</code>. Then add this below <code>ticket</code> in
                    <code>booking</code>:
                </p>
                <CodeView :code="valuesCode" lang="typescript" expanded />
                <p>Both can be empty, which is <code>null</code>.</p>
            </li>
            <li>
                <p>Add the number below the ticket field:</p>
                <CodeView :code="seatsCode" expanded />
                <p>
                    Its two buttons only show a sign, so <code>aria-minus-label</code> and
                    <code>aria-plus-label</code> name them for screen readers.
                </p>
            </li>
            <li>
                <p>Add this below <code>booking</code> in the script:</p>
                <CodeView :code="dataCode" lang="typescript" expanded />
                <p>
                    A day starts at midnight, so <code>today</code> does too. At the end of the
                    template, change <code v-pre>{{ booking }}</code> to
                    <code v-pre>{{ data }}</code>.
                </p>
            </li>
            <li>
                <p>Add the day below the seats:</p>
                <CodeView :code="dayCode" expanded />
                <p>
                    <code>min-date</code> locks the days before today in the calendar.
                    <code>editable</code> lets people type the date too, in the format that is usual
                    in their browser's language. The placeholder shows it.
                </p>
            </li>
            <li>
                <p>
                    A typed date can still be in the past. Check it yourself, at the end of the
                    script:
                </p>
                <CodeView :code="pastCode" lang="typescript" expanded />
                <p>Then add these two to the day's <code>&lt;b-field&gt;</code>:</p>
                <CodeView :code="messageCode" expanded />
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck>
                Click the plus until there are 5 seats. The plus turns pale, and
                <code>seats</code> is 5.
            </LearnCheck>
            <LearnCheck>
                Click the field of the day. In the calendar, the days before today are pale and
                can't be clicked. Choose the last day of the month: <code>day</code> shows it with
                its weekday.
            </LearnCheck>
            <LearnCheck>
                Clear the field, press <kbd>Tab</kbd> to leave it and return. Type a day of last
                year in the same format as the gray text, then press <kbd>Tab</kbd>. The field turns
                red.
            </LearnCheck>
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                If the field never turns red, check that <code>:type</code> and
                <code>:message</code> are on the <code>&lt;b-field&gt;</code> and not on the
                <code>&lt;b-datepicker&gt;</code>. The start of the finished field is:
            </p>
            <CodeView :code="hintCode" expanded />
        </details>

        <h2>The calendar in other countries</h2>
        <p>
            The week starts on Sunday, unless you set <code>first-day-of-week</code>.
            <code>locale</code> sets another language than the browser's. On most phones none of
            this matters, because the field opens the phone's own calendar.
        </p>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const valuesCode = `seats: 1 as number | null,
day: null as Date | null,`

const seatsCode = `<b-field label="Seats">
    <b-numberinput
        v-model="booking.seats"
        :min="1"
        :max="5"
        controls-position="compact"
        aria-minus-label="Fewer seats"
        aria-plus-label="More seats" />
</b-field>`

const dataCode = `const today = new Date()
today.setHours(0, 0, 0, 0)

// The day as text, because JSON would turn it into UTC
const data = computed(() => ({
    ...booking,
    day: booking.day?.toDateString(),
}))`

const dayCode = `<b-field label="Day (required)">
    <b-datepicker
        v-model="booking.day"
        :min-date="today"
        editable
        icon="calendar"
        :placeholder="today.toLocaleDateString()"
        aria-previous-label="Previous month"
        aria-next-label="Next month" />
</b-field>`

const pastCode = `const isPast = computed(
    () => booking.day !== null && booking.day < today,
)`

const messageCode = `:type="isPast ? 'is-danger' : ''"
:message="isPast ? 'Choose today or a later day.' : ''"`

const hintCode = `<b-field
    label="Day (required)"
    :type="isPast ? 'is-danger' : ''"
    :message="isPast ? 'Choose today or a later day.' : ''">`
</script>
