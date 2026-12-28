<template>
    <div class="content">
        <p>Click “Send feedback” in the result. Nothing happens.</p>
        <p>
            A prop only goes one way, from you to the component. An event goes the other way: the
            component tells you that something happened, and you decide what to do about it. You
            listen with <a href="https://vuejs.org/tutorial/#step-4"><code>@</code></a> and the
            event's name.
        </p>

        <h2>Your task</h2>
        <p>Make both buttons do something, and add topic tags that people can remove.</p>
        <ol>
            <li>
                <p>Add this at the end of the script:</p>
                <CodeView :code="scriptCode" lang="typescript" expanded />
                <p>
                    That's a list of topics and three functions. In the script you reach what a
                    <code>ref</code> holds through <code>.value</code>. In the template you leave
                    <code>.value</code> out. <code>: string</code> is TypeScript, and says that a
                    topic is text.
                </p>
            </li>
            <li>
                <p>
                    Add <code>@click="send"</code> to “Send feedback” and
                    <code>@click="startOver"</code> to “Start over”.
                </p>
                <p>
                    Now look at the first line of <code>send</code>. A button with a spinner ignores
                    the mouse, but it still answers <kbd>Enter</kbd>. So <code>send</code> has to
                    check this itself, and stop if it's already sending.
                </p>
            </li>
            <li>
                <p>
                    Add <code>BTag</code> and <code>BTaglist</code> to the import from
                    <code>'buefy'</code>, and put this below the title:
                </p>
                <CodeView :code="tagsCode" expanded />
                <p>
                    <a href="https://vuejs.org/tutorial/#step-7"><code>v-for</code></a> repeats the
                    tag once for each topic, and <code>:key</code> tells Vue which tag is which.
                    <code v-pre>{{ topic }}</code> prints the topic. <code>closable</code> gives
                    each tag a cross. A screen reader can't see a cross, so
                    <code>aria-close-label</code> gives it a name to read out: “Remove Text”.
                </p>
            </li>
            <li>
                <p>
                    Every element has <code>click</code>, but the tag's cross has an event of its
                    own. Open <router-link to="/documentation/tag">Tag</router-link> and find it
                    under “API”, “Events”. Listen for it on <code>&lt;b-tag&gt;</code> and call
                    <code>remove(topic)</code>.
                </p>
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck>
                Click “Send feedback”. It shows a spinner for two seconds, and “Start over” is pale
                until the spinner stops.
            </LearnCheck>
            <LearnCheck>
                Click next to the title, press <kbd>Tab</kbd> until a cross has the focus, then
                press <kbd>Enter</kbd>. The tag goes away, and the focus goes with it.
                <kbd>Tab</kbd> again takes you to the next cross.
            </LearnCheck>
            <LearnCheck> Click “Start over”. All three tags are back. </LearnCheck>
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                If a cross does nothing, check the event's name and the <code>(topic)</code> after
                <code>remove</code>. The event is <code>close</code>. Add this to
                <code>&lt;b-tag&gt;</code>, before the <code>&gt;</code>:
            </p>
            <CodeView :code="closeCode" expanded />
        </details>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const scriptCode = `const allTopics = ['Text', 'Examples', 'Pictures']
const topics = ref(allTopics)

function remove(topic: string) {
    topics.value = topics.value.filter(
        (other) => other !== topic,
    )
}

function startOver() {
    topics.value = allTopics
}

function send() {
    if (isSending.value) return

    isSending.value = true
    // Your request to the server goes here.
    // This only waits two seconds.
    setTimeout(() => {
        isSending.value = false
    }, 2000)
}`

const tagsCode = `<p class="mb-2">Your feedback is about:</p>
<b-taglist>
    <b-tag
        v-for="topic in topics"
        :key="topic"
        closable
        :aria-close-label="\`Remove \${topic}\`">
        {{ topic }}
    </b-tag>
</b-taglist>`

const closeCode = `@close="remove(topic)"`
</script>
