<template>
    <div class="content">
        <p>
            Look at the three buttons. They match, but only because somebody wrote
            <code>type="is-primary"</code> and <code>rounded</code> three times. In a real app it's
            fifty times, and one day somebody forgets it.
        </p>
        <p>
            In this track you build a small kit of your own components out of Buefy's. The first is
            a button that knows how your app's buttons look.
        </p>

        <h2>Your task</h2>
        <p>Move the look of the buttons into a component of your own.</p>
        <ol>
            <li>
                <p>
                    Open <code>src/components/AppButton.vue</code> and replace all of it with this:
                </p>
                <CodeView :code="buttonCode" expanded />
                <p>
                    <code>&lt;slot /&gt;</code> is where the text between your component's tags ends
                    up, such as the word “Save”.
                </p>
            </li>
            <li>
                <p>
                    Open <code>src/App.vue</code> and add this below the import from
                    <code>'buefy'</code>:
                </p>
                <CodeView :code="importCode" lang="typescript" expanded />
            </li>
            <li>
                <p>
                    Further down in <code>src/App.vue</code>, change the three
                    <code>b-button</code> to <code>AppButton</code>, in the end tags too. Remove
                    <code>type="is-primary"</code> and <code>rounded</code> from them. The page
                    doesn't use <code>BButton</code> itself any more, so remove it from the import.
                </p>
                <p>
                    Leave the other attributes where they are. <code>AppButton</code> doesn't
                    declare <code>native-type</code>, <code>icon-left</code> or <code>@click</code>,
                    so Vue passes them to its root, which is the <code>&lt;b-button&gt;</code>. That
                    only works with one root. With two elements side by side, Vue can't tell which
                    one you mean.
                </p>
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck
                >The three buttons look as before, and “Save” still has its icon.</LearnCheck
            >
            <LearnCheck
                >Fill in an email address and press <kbd>Enter</kbd> in the field. “Saved.” appears
                below the buttons.</LearnCheck
            >
            <LearnCheck
                >Press <kbd>Tab</kbd> until “Clear” has the focus, then <kbd>Enter</kbd>. The email
                is gone.</LearnCheck
            >
            <LearnCheck
                >In <code>AppButton.vue</code>, remove <code>rounded</code>. All three buttons
                change. Then put it back.</LearnCheck
            >
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                A button without text means that <code>&lt;slot /&gt;</code> is missing. If “Save”
                does nothing, you also removed <code>native-type="submit"</code>. The button should
                look like this:
            </p>
            <CodeView :code="hintCode" expanded />
        </details>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const buttonCode = `<script setup lang="ts">
import { BButton } from 'buefy'
<\/script>

<template>
    <b-button type="is-primary" rounded>
        <slot />
    </b-button>
</template>`

const importCode = `import AppButton from './components/AppButton.vue'`

const hintCode = `<AppButton native-type="submit" icon-left="check">
    Save
</AppButton>`
</script>
