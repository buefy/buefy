<template>
    <div class="content">
        <p>
            The table fills the page, and there is no place for settings. They don't need a page of
            their own. <code>BTabs</code> puts them behind the list, in the same place, and shows
            one of the two at a time.
        </p>
        <p>
            With <code>v-model</code> your code knows which tab is open. The value is a word that
            you choose, not a number, so it still fits when you add a tab in between.
        </p>

        <h2>Your task</h2>
        <p>Put the table in a tab, and settings in a second one.</p>
        <ol>
            <li>
                <p>
                    At the end of the script in <code>src/App.vue</code>, add the open tab and the
                    setting:
                </p>
                <CodeView :code="stateCode" lang="typescript" expanded />
            </li>
            <li>
                <p>
                    Add <code>BCheckbox</code>, <code>BTabItem</code> and <code>BTabs</code> to the
                    import from <code>'buefy'</code>. Then replace
                    <code>&lt;ThrowbackTable /&gt;</code> with this:
                </p>
                <CodeView :code="tabsCode" expanded />
                <p>
                    The last line is only there so that you can see the value. Buefy sets the roles
                    for screen readers, which say how many tabs there are and which one is selected.
                </p>
                <p>
                    A closed tab is hidden, not removed, so what people enter there is kept. To
                    build a tab only when it's open, there is <code>destroy-on-hide</code>.
                </p>
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck
                >Click “Settings”. The checkbox appears, and the last line says “Open tab:
                settings”.</LearnCheck
            >
            <LearnCheck
                >Tick the checkbox, open “List”, and go back. It is still ticked.</LearnCheck
            >
            <LearnCheck
                >Press <kbd>Tab</kbd> until the open tab has the focus. The right and left arrow
                keys move to the other tab, and <kbd>Enter</kbd> opens it.</LearnCheck
            >
            <LearnCheck
                >Change <code>ref('list')</code> to <code>ref('settings')</code>. The page now
                starts with the settings. Then change it back.</LearnCheck
            >
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                If both tabs look empty, compare the values. The word in <code>ref()</code> has to
                be the <code>value</code> of a tab:
            </p>
            <CodeView :code="hintCode" expanded />
        </details>
        <p>
            After a reload, the list is open again. To come back to the same tab, keep the value in
            the page's address, for example with Vue Router.
        </p>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const stateCode = `const tab = ref('list')
const wantsNews = ref(false)`

const tabsCode = `<b-tabs v-model="tab">
    <b-tab-item label="List" value="list">
        <ThrowbackTable />
    </b-tab-item>
    <b-tab-item label="Settings" value="settings">
        <b-checkbox v-model="wantsNews">
            Send me new throwbacks
        </b-checkbox>
    </b-tab-item>
</b-tabs>
<p>Open tab: {{ tab }}</p>`

const hintCode = `<b-tabs v-model="tab">
    <b-tab-item label="List" value="list">`
</script>
