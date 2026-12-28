<template>
    <div class="content">
        <p>
            Press “Save” with both fields empty. The page says “Saved.”, although the email is
            <code>required</code>. Its placeholder is missing too.
        </p>
        <p>
            <code>TextField</code> declares only <code>label</code> and <code>modelValue</code>, so
            Vue passes the rest to its root. With <code>AppButton</code> that was right, because the
            root was the button. Here it's the <code>&lt;b-field&gt;</code>, which can't do anything
            with a placeholder.
        </p>

        <h2>Your task</h2>
        <p>Send the attributes to the input.</p>
        <ol>
            <li>
                <p>Open <code>src/components/TextField.vue</code> and add this below the import:</p>
                <CodeView :code="optionsCode" lang="typescript" expanded />
                <p>
                    Now the root doesn't get the attributes any more. Without this line, step 2
                    would put them on the field and on the input, and a listener such as
                    <code>@keydown</code> would run twice.
                </p>
                <p>
                    <code>defineOptions</code> needs Vue 3.3. With Vue 3.2, put
                    <code>export default { inheritAttrs: false }</code> in a second
                    <code>&lt;script lang="ts"&gt;</code>, without <code>setup</code>, above the
                    first one.
                </p>
            </li>
            <li>
                <p>
                    In the template of <code>src/components/TextField.vue</code>, add
                    <code>v-bind="$attrs"</code> to the <code>&lt;b-input&gt;</code>, as its first
                    attribute. <code>$attrs</code> holds everything that you didn't declare. A
                    screen reader says “required” now, because the attribute is on the input itself.
                </p>
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck>The email shows “you@example.com” in gray.</LearnCheck>
            <LearnCheck
                >Click in the empty email and press <kbd>Tab</kbd>. The field turns red, with your
                browser's message below it.</LearnCheck
            >
            <LearnCheck
                >Type <code>noor@example.com</code> in it. The message and the red go
                away.</LearnCheck
            >
            <LearnCheck
                >In <code>App.vue</code>, add <code>@keydown="message += '.'"</code> to the email.
                One key in the field gives one dot below the buttons, not two. Then remove
                it.</LearnCheck
            >
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                Two dots for one key mean that <code>defineOptions</code> is missing. The input
                looks like this afterwards:
            </p>
            <CodeView :code="hintCode" expanded />
        </details>
        <h2>Where <code>class</code> and <code>id</code> end up</h2>
        <p>
            <code>BInput</code> does the same inside, with one difference: <code>class</code>,
            <code>style</code> and <code>id</code> stay on its outer element, and the rest goes to
            the real <code>&lt;input&gt;</code>. So a <code>&lt;label for&gt;</code> of your own
            doesn't find the input. The label of <code>BField</code> does.
        </p>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const optionsCode = `defineOptions({ inheritAttrs: false })`

const hintCode = `<b-input
    v-bind="$attrs"
    :model-value="modelValue"
    @update:model-value="
        emit('update:modelValue', String($event))
    " />`
</script>
