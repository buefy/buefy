<template>
    <div>
        <div class="content">
            <p>
                Buefy has a few texts of its own, such as <em>Cancel</em> in a dialog, and names
                that only screen readers announce, such as <em>Next page</em>. They are in English.
                Set all of them in another language with one option.
            </p>
        </div>

        <section>
            <h2 id="set-the-language" class="title is-4">
                <router-link to="#set-the-language"> # </router-link>
                Set the language
            </h2>
            <CodeView :code="preformat(useLanguage)" lang="javascript" expanded />
            <div class="content mt-4">
                <p>
                    <code>texts</code> has the texts. <code>defaultLocale</code> sets the names of
                    days and months, AM and PM, and the format of dates and of numbers in a Progress
                    or Slider, which come from the browser. It also works with
                    <code>app.use(BuefyOptions, options)</code>.
                </p>
            </div>
        </section>
        <hr />

        <section>
            <h2 id="a-language-file" class="title is-4">
                <router-link to="#a-language-file"> # </router-link>
                A language file
            </h2>
            <div class="content">
                <p>
                    Buefy only comes with English. Copy this file, or
                    <code>englishTexts</code> from <code>buefy</code>, and translate the texts:
                </p>
            </div>
            <CodeView title="french.ts" :code="preformat(french)" lang="javascript" expanded />
            <div class="content mt-4">
                <ul>
                    <li>
                        With the type <code>BuefyTexts</code>, TypeScript tells you when a text is
                        missing or a name is misspelled.
                    </li>
                    <li>
                        A name in braces stands for a value. Put it where your language needs it, or
                        leave it out. Don't translate the name. Numbers are filled in as they are:
                        <code>defaultLocale</code> doesn't format the ones in the texts of a
                        Pagination.
                    </li>
                    <li>
                        A text that is missing is in English. An empty one, <code>''</code>, stays
                        empty, so a button can lose its name.
                    </li>
                    <li>
                        All texts are strings, so a language can also be a JSON file or come from a
                        server.
                    </li>
                    <li>
                        A new version of Buefy can add texts. Until you translate them, they are in
                        English, and TypeScript tells you which ones are missing.
                    </li>
                </ul>
            </div>
        </section>
        <hr />

        <section>
            <h2 id="change-some-texts" class="title is-4">
                <router-link to="#change-some-texts"> # </router-link>
                Change only some texts
            </h2>
            <CodeView :code="preformat(someTexts)" lang="javascript" expanded />
            <div class="content mt-4">
                <p>
                    The others stay as they are. If a text is set in several places, this one wins:
                </p>
                <ol>
                    <li>The prop, such as <code>confirm-text</code>.</li>
                    <li>
                        The option for a single text, such as
                        <code>defaultDialogConfirmText</code>.
                    </li>
                    <li><code>texts</code>.</li>
                    <li>English.</li>
                </ol>
                <p>
                    So remove options such as <code>defaultDialogConfirmText</code> if you use
                    <code>texts</code> for more than one language.
                </p>
                <p>
                    The options of the Theme Switcher, such as
                    <code>defaultThemeSwitcherLabel</code>, are in English by default. So if you set
                    one to exactly that English text, <code>texts</code> wins.
                </p>
            </div>
        </section>
        <hr />

        <section>
            <h2 id="change-the-language" class="title is-4">
                <router-link to="#change-the-language"> # </router-link>
                Change the language while the app runs
            </h2>
            <div class="content">
                <p>
                    Components that are already on the page keep their texts. New ones, and dialogs
                    and notices that you open later, use the new language. To change the whole page,
                    give its outer element a <code>key</code> and change that too:
                </p>
            </div>
            <CodeView :code="preformat(changeLanguage)" lang="html" expanded />
            <div class="content mt-4">
                <p>
                    A new <code>key</code> makes the components again. They lose what they don't
                    keep in a store or a parent, such as a half-filled form. Loading the page again
                    also works.
                </p>
                <p>
                    <code>setOptions()</code> adds to the texts that are already set. Use complete
                    languages here: a text that is missing in the new one stays in the old one.
                </p>
            </div>
        </section>
        <hr />

        <section>
            <h2 id="on-a-server" class="title is-4">
                <router-link to="#on-a-server"> # </router-link>
                On a server
            </h2>
            <div class="content">
                <p>
                    The texts belong to one app. A server makes a new app for each visitor, so it
                    can answer in several languages at the same time. Choose the language where you
                    call
                    <code>app.use()</code>, and use the same one in the browser. Don't use
                    <code>ConfigProgrammatic.setOptions()</code> for this, because it changes the
                    language of every visitor.
                </p>
            </div>
        </section>
        <hr />

        <section>
            <h2 id="other-texts" class="title is-4">
                <router-link to="#other-texts"> # </router-link>
                What it doesn't change
            </h2>
            <div class="content">
                <ul>
                    <li>
                        Texts that only you can know, such as the label of a field, the
                        <code>aria-label</code> of a Slider or the placeholder of an Input. Set them
                        with props.
                    </li>
                    <li>
                        Names that are empty unless you set the prop, such as
                        <code>aria-previous-label</code> of a Carousel and
                        <code>aria-page-label</code> of a Pagination.
                    </li>
                    <li>
                        Messages of the browser about invalid fields, and its own date and time
                        pickers on phones. They follow the language of the browser.
                    </li>
                    <li>
                        The direction of the page. See
                        <router-link to="/documentation/right-to-left">Right-to-Left</router-link>.
                    </li>
                </ul>
            </div>
        </section>
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

import CodeView from '@/components/CodeView.vue'
import { preformat } from '@/utils'

import french from './examples/french.ts?raw'
import { changeLanguage, someTexts, useLanguage } from './usage/languages'

export default defineComponent({
    components: { CodeView },
    data() {
        return { changeLanguage, french, someTexts, useLanguage }
    },
    methods: { preformat },
})
</script>
