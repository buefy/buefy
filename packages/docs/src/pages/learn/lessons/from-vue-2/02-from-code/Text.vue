<template>
    <div class="content">
        <p>
            Click “Leave the club”. No dialog opens, and the problem below the result says that
            <code>confirm</code> is not a function.
        </p>
        <p>
            In Buefy 0.9, <code>DialogProgrammatic</code> and <code>ToastProgrammatic</code> were
            objects. You could import one and call it. In Buefy 3 they are classes, so the import
            still works, but the call fails.
        </p>

        <h2>Your task</h2>
        <p>
            Open the dialog and the toasts with the functions that Buefy has for
            <code>&lt;script setup&gt;</code>.
        </p>
        <ol>
            <li>
                <p>Replace the two imports from <code>'buefy'</code> with this:</p>
                <CodeView :code="importCode" lang="typescript" expanded />
                <p>
                    Call both here, at the top of the script. They find Buefy through the component
                    that is being set up, so inside <code>leave</code> it would be too late.
                </p>
            </li>
            <li>
                <p>
                    Change <code>Dialog.confirm</code> to <code>dialog.confirm</code>, and
                    <code>Toast.open</code> to <code>toast.open</code> in both places. What you pass
                    stays the same.
                </p>
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck> Click “Leave the club”. A dialog asks if you are sure. </LearnCheck>
            <LearnCheck> Click “Stay”. You are still a member. </LearnCheck>
            <LearnCheck>
                Press <kbd>Tab</kbd> until “Leave the club” has the focus, then <kbd>Enter</kbd>,
                then <kbd>Esc</kbd>. The dialog opens and closes, and you are still a member.
            </LearnCheck>
            <LearnCheck>
                Click “Leave the club” again, then “Leave”. A toast says that you left, and so does
                the page.
            </LearnCheck>
            <LearnCheck> Click “Join the club”. A toast welcomes you back. </LearnCheck>
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                If one of the buttons does nothing, look for a <code>Toast</code> or
                <code>Dialog</code> with a capital letter.
            </p>
            <p>
                If the page is empty after step 1, compare the import with the two lines below it.
                The names must match.
            </p>
        </details>

        <h2>Where these functions don't fit</h2>
        <p>
            A component that uses <code>this</code> needs no change:
            <code>this.$buefy.toast.open()</code> and <code>this.$buefy.dialog.confirm()</code> work
            as before.
        </p>
        <p>
            Outside a component, such as in a store, make the object yourself with
            <code>new ToastProgrammatic(app)</code>. <code>app</code> is what
            <code>createApp()</code> returned.
        </p>
        <p>
            Snackbar, notification, modal and loading changed in the same way. A search for
            <code>Programmatic</code> finds them all.
        </p>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const importCode = `import { useDialog, useToast } from 'buefy'

const dialog = useDialog()
const toast = useToast()`
</script>
