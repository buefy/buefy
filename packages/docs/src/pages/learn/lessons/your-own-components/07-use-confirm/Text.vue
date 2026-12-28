<template>
    <div class="content">
        <p>Press “Delete account”. It's gone, and nobody asked.</p>
        <p>
            Buefy has a dialog for that. Put it behind one function, and every page can ask with one
            line. That's a composable, and its name starts with <code>use</code>.
        </p>

        <h2>Your task</h2>
        <p>Build <code>useConfirm</code> and ask before deleting.</p>
        <ol>
            <li>
                <p>
                    Open <code>src/composables/useConfirm.ts</code> and replace all of it with this:
                </p>
                <CodeView :code="confirmCode" lang="typescript" expanded />
                <p>
                    It returns a promise: an answer that comes later. “Delete” means
                    <code>true</code>, everything else means <code>false</code>.
                    <code>opener</code> is the button that was pressed, and it gets the focus back
                    at the end.
                </p>
                <p>
                    <code>h()</code> makes an element from code. A plain text would be shown as
                    HTML, which is dangerous with words that people typed. And
                    <code>role="alert"</code> makes a screen reader say the question.
                </p>
            </li>
            <li>
                <p>
                    If the page changes while the dialog is open, the dialog stays on the screen.
                    This step closes it. In <code>src/composables/useConfirm.ts</code>, add
                    <code>onBeforeUnmount</code> to the import from <code>'vue'</code>, and this
                    below <code>const dialog = useDialog()</code>:
                </p>
                <CodeView :code="leaveCode" lang="typescript" expanded />
                <p>
                    Then write <code>const box = </code> in front of <code>dialog.confirm({</code>,
                    and this below the <code>})</code> that ends it:
                </p>
                <CodeView :code="closeCode" lang="typescript" expanded />
                <p>
                    <code>leave</code> closes an open dialog and answers <code>false</code>.
                    <code>'close' in box</code> is for TypeScript: with another setting of Buefy,
                    <code>confirm()</code> returns a promise.
                </p>
                <p>
                    You won't see a difference here, because this app has only one page. In an app
                    with more pages, you will.
                </p>
            </li>
            <li>
                <p>Open <code>src/App.vue</code> and add this below the other imports:</p>
                <CodeView :code="importCode" lang="typescript" expanded />
            </li>
            <li>
                <p>
                    In <code>src/App.vue</code>, replace the function
                    <code>deleteAccount</code> with this:
                </p>
                <CodeView :code="deleteCode" lang="typescript" expanded />
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck
                >Press “Delete account”. A dialog asks, with “Keep” and a red “Delete”. “Keep” has
                the focus, so a second <kbd>Enter</kbd> deletes nothing.</LearnCheck
            >
            <LearnCheck
                >Press <kbd>Esc</kbd>. The dialog closes, nothing is deleted, and “Delete account”
                has the focus again.</LearnCheck
            >
            <LearnCheck
                >Press <kbd>Enter</kbd>, then <kbd>Tab</kbd> to “Delete” and <kbd>Enter</kbd> again.
                “Account deleted.” appears.</LearnCheck
            >
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                If you get an error about <code>confirm</code>, check where
                <code>const ask = useConfirm()</code> is. It belongs in the script itself, not in a
                function.
            </p>
        </details>
        <h2>When to make a component, and when not</h2>
        <p>You have a kit now. Copy it into your own app, and add to it when:</p>
        <ul>
            <li>the same props are in three places,</li>
            <li>your app has its own word for it, such as <code>kind="danger"</code>,</li>
            <li>two components always come together.</li>
        </ul>
        <p>
            Don't make one for a single use, and don't repeat the props of a big component. Let Vue
            pass them on, as in lesson 4.
        </p>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const confirmCode = `import { h } from 'vue'
import { useDialog } from 'buefy'

export function useConfirm() {
    const dialog = useDialog()

    return (question: string) =>
        new Promise<boolean>((resolve) => {
            const opener = document.activeElement as HTMLElement | null
            const answer = (isYes: boolean) => {
                opener?.focus()
                resolve(isYes)
            }
            dialog.confirm({
                message: [h('span', { role: 'alert' }, question)],
                type: 'is-danger',
                confirmText: 'Delete',
                cancelText: 'Keep',
                focusOn: 'cancel',
                ariaRole: 'alertdialog',
                ariaModal: true,
                onConfirm: () => answer(true),
                onCancel: () => answer(false),
            })
        })
}`

const leaveCode = `let leave = () => {}
onBeforeUnmount(() => leave())`

const closeCode = `leave = () => {
    if ('close' in box) box.close()
    resolve(false)
}`

const importCode = `import { useConfirm } from './composables/useConfirm'`

const deleteCode = `const ask = useConfirm()

async function deleteAccount() {
    if (await ask('Delete your account?')) {
        message.value = 'Account deleted.'
    }
}`
</script>
