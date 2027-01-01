<template>
    <div class="content">
        <p>
            Say you only want talks from the early nineties. You can sort by “Released” and go
            through the pages, but neither of your two fields helps.
        </p>
        <p>A first and a last day would help. People choose them in a calendar or type them.</p>

        <h2>Your task</h2>
        <p>Add two date pickers, “From” and “Until”.</p>
        <ol>
            <li>
                <p>Above <code>contains</code>, add:</p>
                <CodeView :code="datesCode" lang="typescript" expanded />
                <p>
                    <code>null</code> means that no day is chosen. Give the
                    <code>&lt;filter-bar&gt;</code> <code>v-model:from="from"</code> and
                    <code>v-model:until="until"</code>.
                </p>
            </li>
            <li>
                <p>Replace <code>found</code>:</p>
                <CodeView :code="foundCode" lang="typescript" expanded />
                <p>
                    Dates that are written like <code>1990-01-31</code> sort like words, so you can
                    compare them. Don't use <code>new Date(row.released)</code> here. That is
                    midnight in London, when the Americas still have the day before.
                </p>
            </li>
            <li>
                <p>
                    Now open <code>src/components/FilterBar.vue</code>. Add
                    <code>BDatepicker</code> to the import from <code>'buefy'</code>. At the end of
                    the script, add:
                </p>
                <CodeView :code="modelCode" lang="typescript" expanded />
                <p>The example shows how to write a date in the browser's language.</p>
            </li>
            <li>
                <p>Below the maintainer field, add:</p>
                <CodeView :code="fieldCode" expanded />
                <p>
                    <code>editable</code> lets people type, which is the fastest way with a
                    keyboard. If Buefy can't read a date, it empties the field without a message, so
                    the example matters. Without <code>focused-date</code> the calendar would open
                    on today's month, far from 1990.
                </p>
                <p>If the calendar is cut off, enlarge the result.</p>
            </li>
            <li>
                <p>
                    Add the same field once more, with <code>label="Until"</code> and
                    <code>v-model="until"</code>.
                </p>
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck>
                Click into “From” and choose 1 January 1990. The count says “58 of 60 throwbacks”.
            </LearnCheck>
            <LearnCheck>
                In “Until”, type 31 December 1995 as the example shows, and press <kbd>Tab</kbd>.
                Six throwbacks are left, all from 1990 to 1995.
            </LearnCheck>
            <LearnCheck>
                Delete the text of both fields and press <kbd>Tab</kbd>. All 60 are back.
            </LearnCheck>
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                If a typed date disappears, Buefy could not read it. Compare it with the example in
                the empty field.
            </p>
        </details>

        <h2>Calendar or keyboard</h2>
        <p>
            A click opens the calendar, and <kbd>Tab</kbd> then goes into it. <kbd>Esc</kbd> closes
            it and brings people back to “From”. For those who come with <kbd>Tab</kbd> it stays
            closed, and the next <kbd>Tab</kbd> moves to “Until”. On a phone, the phone's own
            calendar opens.
        </p>
        <p>
            <code>BDatepicker</code> can also hold both days in one calendar, with
            <code>range</code>. People can type that too, but they have to write both days into one
            field, with “ - ” between them.
        </p>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const modelCode = `const from = defineModel<Date | null>('from', {
    required: true,
})
const until = defineModel<Date | null>('until', {
    required: true,
})
const start = new Date(1990, 0, 31)
const example = \`Such as \${start.toLocaleDateString()}\``

const fieldCode = `<b-field class="column" label="From">
    <b-datepicker
        v-model="from"
        editable
        :focused-date="start"
        :placeholder="example"
        aria-previous-label="Previous month"
        aria-next-label="Next month" />
</b-field>`

const datesCode = `const from = ref<Date | null>(null)
const until = ref<Date | null>(null)

// As in the data: 1990-01-31. The first month is 0.
const asText = (date: Date) =>
    [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, '0'),
        String(date.getDate()).padStart(2, '0'),
    ].join('-')`

const foundCode = `const found = computed(() =>
    throwbacks.filter(
        (row) =>
            contains(row.title, search.value) &&
            contains(row.maintainer, maintainer.value) &&
            (!from.value ||
                row.released >= asText(from.value)) &&
            (!until.value ||
                row.released <= asText(until.value)),
    ),
)`
</script>
