<template>
    <div class="content">
        <p>
            The field on this page has no label, although the code gives it one. “Show my card”
            opens nothing and causes a problem.
        </p>
        <p>
            It's the profile page again, in another old form. The card is a component of its own
            now, and the script opens it in a modal.
        </p>

        <h2>Your task</h2>
        <p>Bring back the label, then open and close the card.</p>
        <ol>
            <li>
                <p>
                    Replace <code>&lt;template slot="label"&gt;</code> with
                    <code>&lt;template #label&gt;</code>. Vue 3 ignores the old form, and shows
                    nothing in its place.
                </p>
                <p>
                    Slots with data changed too: <code>slot-scope="props"</code> is now
                    <code>v-slot="props"</code>. Vue 2.6 knows both new forms already, so you can
                    change your slots before you upgrade.
                </p>
            </li>
            <li>
                <p>
                    In <code>showCard</code>, delete the line <code>parent: this,</code>. In Buefy
                    0.9 it made the modal a child of this component. Now it causes an error.
                </p>
                <p>The card opens. Its “Close” button doesn't work yet.</p>
            </li>
            <li>
                <p>
                    Open <code>src/components/MemberCard.vue</code>. Below <code>props</code>, add
                    <code>emits: ['close'],</code>. Then replace
                    <code>this.$parent.close()</code> with <code>this.$emit('close')</code>.
                </p>
                <p>The modal hears this event and closes itself.</p>
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck> The field has the label “Name”, with a tag next to it. </LearnCheck>
            <LearnCheck> Click “Show my card”. A card with the name opens. </LearnCheck>
            <LearnCheck>
                Click “Close” on the card. It is gone, and there is no problem below the result.
            </LearnCheck>
            <LearnCheck>
                Press <kbd>Tab</kbd> until “Show my card” has the focus, then <kbd>Enter</kbd>, then
                <kbd>Esc</kbd>. The card opens and closes.
            </LearnCheck>
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                If “Close” does nothing, check that the word in <code>$emit</code> is
                <code>close</code>, in quotes.
            </p>
            <p>
                To open the other file, click its name in the list of files, or the name of the file
                above the code.
            </p>
        </details>

        <h2>Two changes that cause no error</h2>
        <p>
            Tooltips now choose their own side instead of the top. And
            <code>:active="false"</code> no longer hides a message: write
            <code>:model-value="false"</code>.
        </p>
        <p>
            Nothing warns you about those.
            <router-link to="/documentation/migration">Migrating from Vue 2</router-link> has the
            commands to search all of it, every renamed prop, and a list of what to check at the
            end.
        </p>
    </div>
</template>

<script setup lang="ts">
import { LearnCheck, LearnChecks } from '@/learn/checks'
</script>
