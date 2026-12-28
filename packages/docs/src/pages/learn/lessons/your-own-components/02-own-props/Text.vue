<template>
    <div class="content">
        <p>Which of the three buttons is the dangerous one? You have to read them to find out.</p>
        <p>
            You could write <code>type="is-danger"</code> on “Delete account”. But then every page
            decides again what danger looks like. Give <code>AppButton</code> a prop that says what
            the button is for, and the look is decided once.
        </p>

        <h2>Your task</h2>
        <p>Add a prop <code>kind</code> with three values, and use it.</p>
        <ol>
            <li>
                <p>
                    Open <code>src/components/AppButton.vue</code> and add this at the end of the
                    script:
                </p>
                <CodeView :code="propsCode" lang="typescript" expanded />
                <p>
                    <code>defineProps</code> lists the props and what they can be. The question mark
                    makes <code>kind</code> optional, and <code>withDefaults</code> says what it is
                    when nobody sets it. A prop you declare stays in your component, so
                    <code>kind</code> isn't passed to the <code>&lt;b-button&gt;</code>.
                </p>
            </li>
            <li>
                <p>
                    In the template of <code>src/components/AppButton.vue</code>, replace
                    <code>type="is-primary"</code> with <code>v-bind="looks[kind]"</code>. It sets
                    all the props in that object.
                </p>
            </li>
            <li>
                <p>
                    Open <code>src/App.vue</code> and add <code>kind="quiet"</code> to the button
                    “Clear”.
                </p>
            </li>
            <li>
                <p>
                    Also in <code>src/App.vue</code>, add <code>kind="danger"</code> to “Delete
                    account”. The words have to stay clear without the red, because not everybody
                    sees it.
                </p>
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck
                >“Save” is filled, “Clear” has only an outline, and “Delete account” is
                red.</LearnCheck
            >
            <LearnCheck
                >Press <kbd>Tab</kbd> until “Delete account” has the focus, then <kbd>Enter</kbd>.
                “Account deleted.” appears.</LearnCheck
            >
            <LearnCheck
                >In <code>AppButton.vue</code>, change <code>is-danger</code> to
                <code>is-warning</code>. Only “Delete account” changes. Then change it
                back.</LearnCheck
            >
            <LearnCheck
                >In <code>App.vue</code>, add <code>type="is-success"</code> to “Save”. It turns
                green, because what you write on the component overrides what is inside. Then remove
                it.</LearnCheck
            >
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                Is a button plain white? Then <code>kind</code> has a typo, such as
                <code>dangr</code>. You get no error for that here. If all three look the same,
                check the button in <code>AppButton.vue</code>:
            </p>
            <CodeView :code="hintCode" expanded />
        </details>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const propsCode = `withDefaults(
    defineProps<{
        kind?: 'main' | 'quiet' | 'danger'
    }>(),
    { kind: 'main' },
)

const looks = {
    main: { type: 'is-primary' },
    quiet: { type: 'is-primary', outlined: true },
    danger: { type: 'is-danger' },
}`

const hintCode = `<b-button v-bind="looks[kind]" rounded>
    <slot />
</b-button>`
</script>
