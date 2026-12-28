<template>
    <div class="content">
        <p>
            Leila Haddad wants to host a show on Sundays. Try to add that name: there is no way to
            do it on the page.
        </p>
        <h2>Your task</h2>
        <p>Add a button “Add somebody” above the table. It opens a form in a modal.</p>
        <ul>
            <li>
                The form asks for a name, an email address and a role.
                <code>src/components/MemberForm.vue</code> is empty and waiting for it.
            </li>
            <li>
                Name and email are required. Use <code>TextField</code> for both. It's the one from
                <router-link :to="{ name: 'learn/your-own-components/app-button' }"
                    >Build your own components</router-link
                >, with <code>label</code> and <code>v-model</code>. Everything else you write on
                it, such as <code>required</code> or <code>type="email"</code>, goes to its input.
                New is <code>focus()</code>, which you can call through a <code>ref</code>.
            </li>
            <li>
                “Save” adds a row at the end of the table, with today as the day of joining, and a
                toast says who was added. Buefy shows a <code>message</code> that is a string as
                HTML, so a name with code in it would run in your page. Give it an array with the
                string in it, and the name stays text.
            </li>
            <li>
                “Cancel”, <kbd>Esc</kbd> and a click beside the form close it, and nobody is added.
            </li>
            <li>
                When the form opens, you can type the name right away. When it closes, the focus is
                back on “Add somebody”.
            </li>
        </ul>
        <LearnChecks>
            <LearnCheck
                >Open the form, type “Leila Haddad” without clicking anywhere, and press “Save”. The
                form stays open, and the focus is in the email field. Press <kbd>Tab</kbd> without
                typing anything: the field turns red.</LearnCheck
            >
            <LearnCheck
                >Type <code>leila@example.com</code> and press <kbd>Enter</kbd>. The ninth row is
                Leila Haddad, with today's date, and a toast says so.</LearnCheck
            >
            <LearnCheck
                >Open the form again and press <kbd>Tab</kbd> many times. The focus goes round in
                the form and never gets out.</LearnCheck
            >
            <LearnCheck
                >Press <kbd>Esc</kbd>. There are still nine rows, and “Add somebody” has the
                focus.</LearnCheck
            >
            <LearnCheck
                >Add somebody with the name <code>&lt;b&gt;Ann&lt;/b&gt;</code>. The toast shows the
                name just like that, and nothing in it is bold.</LearnCheck
            >
        </LearnChecks>
        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                If “Save” does nothing at all, it needs <code>native-type="submit"</code>. If the
                focus gets lost when the form closes, listen for <code>after-leave</code> on the
                <code>&lt;b-modal&gt;</code> and call <code>focus()</code> there.
            </p>
            <p>
                For today's date there is a trick, because Sweden writes dates the way
                <code>data.ts</code> does. <code>toISOString()</code> would give the date in UTC,
                and in the evening in New York that's already tomorrow.
            </p>
            <CodeView :code="dateCode" lang="typescript" expanded />
            <p>
                With Vue 3.2, <code>TextField</code> needs the change from
                <router-link :to="{ name: 'learn/your-own-components/pass-on' }"
                    >Send attributes where they belong</router-link
                >.
            </p>
            <p>
                The rest is in
                <router-link :to="{ name: 'learn/ask-before-you-delete/edit-in-a-modal' }"
                    >Edit in a modal</router-link
                >
                and in
                <router-link :to="{ name: 'learn/build-a-form/success-toast' }"
                    >Say that it worked</router-link
                >.
            </p>
        </details>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const dateCode = `const joined = new Date().toLocaleDateString('sv')`
</script>
