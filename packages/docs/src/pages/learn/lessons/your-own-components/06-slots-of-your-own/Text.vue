<template>
    <div class="content">
        <p>
            Scroll down in the result to where the form ends and “Form data” begins. There is no
            line and no box, only a small heading.
        </p>
        <p>
            Your app will have more pages with settings, each with the same boxes: a title, some
            content, and often buttons at the bottom. Buefy has no component for that, because
            Bulma's classes for a
            <a href="https://bulma.io/documentation/components/card/" target="_blank" rel="noopener"
                >card</a
            >
            are enough. Yours adds three slots, and each page fills in its own parts.
        </p>

        <h2>Your task</h2>
        <p>Build <code>SettingsPanel</code> and put the page into two of them.</p>
        <ol>
            <li>
                <p>
                    Open <code>src/components/SettingsPanel.vue</code> and replace the comment with
                    this:
                </p>
                <CodeView :code="panelCode" expanded />
                <p>
                    A slot with a name gets the <code>&lt;template&gt;</code> of that name, and the
                    one without gets the rest. <code>$slots.actions</code> says whether somebody
                    fills that slot.
                </p>
                <p>
                    The title is an <code>&lt;h2&gt;</code> for a reason. Many people with a screen
                    reader jump from heading to heading, and now each panel is one of their stops.
                </p>
            </li>
            <li>
                <p>Open <code>src/App.vue</code> and add this below the import of the button:</p>
                <CodeView :code="importCode" lang="typescript" expanded />
            </li>
            <li>
                <p>
                    In <code>src/App.vue</code>, put this into the <code>&lt;form&gt;</code>. Move
                    the fields and the buttons to where the comments are. Remove the
                    <code>&lt;div class="buttons mt-5"&gt;</code> around the buttons, because the
                    panel has one.
                </p>
                <CodeView :code="profileCode" expanded />
            </li>
            <li>
                <p>
                    In <code>src/App.vue</code>, replace the <code>&lt;h2&gt;</code> and the
                    <code>&lt;pre&gt;</code> with this:
                </p>
                <CodeView :code="dataCode" expanded />
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck>You see two boxes, with the titles “Profile” and “Form data”.</LearnCheck>
            <LearnCheck
                >“Profile” has the three buttons below a line. “Form data” has no line and no empty
                space for buttons.</LearnCheck
            >
            <LearnCheck
                >Fill in an email address and press <kbd>Enter</kbd>. “Saved.” appears, as
                before.</LearnCheck
            >
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                Are the buttons missing, or above the line? They have to be inside their template:
            </p>
            <CodeView :code="hintCode" expanded />
        </details>
        <h2>When you wrap a big component</h2>
        <p>
            A component around <code>BTable</code> has to pass on the table's slots too, or nobody
            can use them. This goes between its tags:
        </p>
        <CodeView :code="forwardCode" expanded />
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const panelCode = `<div class="card">
    <header class="card-header">
        <h2 class="card-header-title">
            <slot name="title" />
        </h2>
    </header>
    <div class="card-content">
        <slot />
    </div>
    <footer
        v-if="$slots.actions"
        class="card-footer p-4">
        <div class="buttons">
            <slot name="actions" />
        </div>
    </footer>
</div>`

const importCode = `import SettingsPanel from './components/SettingsPanel.vue'`

const profileCode = `<SettingsPanel>
    <template #title>Profile</template>

    <!-- the two fields -->

    <template #actions>
        <!-- the three buttons -->
    </template>
</SettingsPanel>`

const dataCode = `<SettingsPanel>
    <template #title>Form data</template>
    <pre>{{ form }}</pre>
</SettingsPanel>`

const hintCode = `<template #actions>
    <AppButton native-type="submit" icon-left="check">
        Save
    </AppButton>
    ...
</template>`

const forwardCode = `<template v-for="(_, name) in $slots" #[name]="props">
    <slot :name="name" v-bind="props ?? {}" />
</template>`
</script>
