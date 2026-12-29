<template>
    <div class="content">
        <p>
            Type in “Name”, and the page greets <code>[object InputEvent]</code>. Click “Show my
            card”, and nothing opens.
        </p>
        <p>
            This profile page is from an app on Buefy 0.9, the version for Vue 2. Buefy 3 has the
            same components, but two of the bindings here no longer work. No problem is reported
            either: Vue 3 takes a prop that it doesn't know for an HTML attribute.
        </p>

        <h2>Your task</h2>
        <p>
            Make the name and the card work again. The script can stay as it is, because Vue 3 still
            runs <code>data</code> and <code>methods</code>.
        </p>
        <ol>
            <li>
                <p>
                    In the template, replace <code>:value="name" @input="rename"</code> with this:
                </p>
                <CodeView :code="inputCode" expanded />
                <p>
                    The old <code>input</code> event brought the text. Now <code>@input</code> gets
                    the browser's event, and the text comes with <code>update:model-value</code>.
                </p>
                <p>
                    Because <code>rename</code> does nothing else, a plain
                    <code>v-model="name"</code> would do the same here. It works as it did before.
                </p>
            </li>
            <li>
                <p>
                    On the modal, replace <code>:active.sync="isOpen"</code> with
                    <code>v-model="isOpen"</code>. Vue 3 has no <code>.sync</code>.
                </p>
                <p>
                    Some props keep their name. It goes after <code>v-model:</code>. A table's
                    <code>:selected.sync="row"</code> is now <code>v-model:selected="row"</code>.
                </p>
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck>
                “Name” has “Tomasz Nowak” in it. Change it, and the greeting follows.
            </LearnCheck>
            <LearnCheck> Click “Show my card”. A card with the name opens. </LearnCheck>
            <LearnCheck>
                Click “Close”, open the card again and press <kbd>Esc</kbd>. It closes both times.
            </LearnCheck>
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                If the greeting shows <code>[object InputEvent]</code>, the input still has
                <code>@input</code>.
            </p>
            <p>If the card doesn't open, look for a <code>.sync</code> that is left.</p>
        </details>

        <h2>Find them in your own app</h2>
        <p>
            Search for <code>.sync</code>, <code>:value</code>, <code>:active</code> and
            <code>@input</code>. Don't replace every one you find: some components, such as Button
            and Progress, still have <code>active</code> or <code>value</code>.
            <router-link to="/documentation/migration">Migrating from Vue 2</router-link> lists the
            old and the new name for each component.
        </p>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const inputCode = `:model-value="name"
@update:model-value="rename"`
</script>
