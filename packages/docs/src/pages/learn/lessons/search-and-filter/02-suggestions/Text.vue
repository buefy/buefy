<template>
    <div class="content">
        <p>
            Who maintains the most talks? To filter by maintainer, you'd have to know how the names
            are written, and <code>@retro.ricky</code> isn't something you'd guess.
        </p>
        <p><code>BAutocomplete</code> is a text field that offers the names while people type.</p>

        <h2>Your task</h2>
        <p>Add a field for the maintainer, with suggestions.</p>
        <ol>
            <li>
                <p>Below <code>search</code>, add:</p>
                <CodeView :code="namesCode" lang="typescript" expanded />
                <p>A <code>Set</code> keeps each name only once.</p>
            </li>
            <li>
                <p>Replace <code>found</code>, so that both filters have to match:</p>
                <CodeView :code="foundCode" lang="typescript" expanded />
                <p>
                    A part of a name is enough, so nobody has to choose from the list. That matters:
                    screen readers don't say which suggestion is marked, but they do say the new
                    count.
                </p>
            </li>
            <li>
                <p>Replace the <code>&lt;filter-bar&gt;</code>:</p>
                <CodeView :code="barCode" expanded />
            </li>
            <li>
                <p>
                    Now open <code>src/components/FilterBar.vue</code>. Replace the import from
                    <code>'buefy'</code> with these:
                </p>
                <CodeView :code="importCode" lang="typescript" expanded />
                <p>At the end of the script, add:</p>
                <CodeView :code="suggestCode" lang="typescript" expanded />
                <p>
                    The app gives the bar all names. Buefy shows the list that it gets and doesn't
                    filter it, so <code>suggestions</code> holds only those that match what is
                    typed.
                </p>
            </li>
            <li>
                <p>Below the title field, add:</p>
                <CodeView :code="fieldCode" expanded />
                <p>
                    <code>open-on-focus</code> shows the names before anyone types.
                    <code>clearable</code> adds a cross for the mouse. <kbd>Tab</kbd> doesn't stop
                    there, so with a keyboard, people select the text and delete it.
                </p>
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck> Click into “Maintainer”. A list of names opens. </LearnCheck>
            <LearnCheck>
                Type “@re”. The list has only “@retro.ricky”, and the table already shows only that
                maintainer's four throwbacks.
            </LearnCheck>
            <LearnCheck>
                Empty the field and type “@c”. Press <kbd>↓</kbd> until “@cursor.cal” is marked,
                then <kbd>Enter</kbd>. The name is in the field, and the table has four rows.
            </LearnCheck>
            <LearnCheck>
                Empty the field again, with the keyboard or its cross. All 60 are back.
            </LearnCheck>
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                If the list never changes, look for <code>:data="suggestions"</code>. With
                <code>maintainers</code> it always shows all names.
            </p>
        </details>

        <p>
            Sometimes only a name from the list will do, such as for sending a message. Then act on
            the <code>select</code> event instead of the text.
        </p>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const importCode = `import { computed } from 'vue'
import { BAutocomplete, BField, BInput } from 'buefy'`

const suggestCode = `const props = defineProps<{ maintainers: string[] }>()
const maintainer = defineModel<string>('maintainer', {
    required: true,
})
const suggestions = computed(() =>
    props.maintainers.filter((name) =>
        name.includes(maintainer.value.trim().toLowerCase()),
    ),
)`

const fieldCode = `<b-field class="column" label="Maintainer">
    <b-autocomplete
        v-model="maintainer"
        :data="suggestions"
        open-on-focus
        clearable
        icon="account" />
</b-field>`

const namesCode = `const maintainer = ref('')
const maintainers = [
    ...new Set(throwbacks.map((row) => row.maintainer)),
].sort()`

const foundCode = `const found = computed(() =>
    throwbacks.filter(
        (row) =>
            contains(row.title, search.value) &&
            contains(row.maintainer, maintainer.value),
    ),
)`

const barCode = `<filter-bar
    v-model:search="search"
    v-model:maintainer="maintainer"
    :maintainers="maintainers" />`
</script>
