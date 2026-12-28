<template>
    <div class="content">
        <p>
            Everything in the result works, and everything is stacked at the left edge: stars,
            switch, comment, tags, buttons.
        </p>
        <p>
            Buefy has no component for a card or for columns, because Bulma's CSS classes do that
            already. You put them on plain HTML tags.
        </p>

        <h2>Your task</h2>
        <p>Put everything in a card, and line things up.</p>
        <ol>
            <li>
                <p>
                    Remove the heading “Feedback data” and the <code>&lt;pre&gt;</code> below it.
                    They were only there to show you the values.
                </p>
            </li>
            <li>
                <p>
                    Put this
                    <a href="https://bulma.io/documentation/components/card/">card</a> around
                    everything, in place of the title. The last two lines go above
                    <code>&lt;/section&gt;</code>:
                </p>
                <CodeView :code="cardCode" expanded />
                <p>The spaces at the start of the lines don't matter.</p>
            </li>
            <li>
                <p>
                    Replace the fields of the stars and the switch with two
                    <a href="https://bulma.io/documentation/columns/basics/">columns</a>:
                </p>
                <CodeView :code="columnsCode" expanded />
            </li>
            <li>
                <p>
                    Find <code>class="buttons"</code> and change it to
                    <code>class="buttons is-right"</code>.
                </p>
                <p>
                    The short classes that you pasted earlier are Bulma's too. <code>mt-5</code> and
                    <code>mb-2</code>
                    <a href="https://bulma.io/documentation/helpers/spacing-helpers/">make space</a>
                    at the top and at the bottom, also on a Buefy component.
                </p>
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck> “Feedback data” and the values below it are gone. </LearnCheck>
            <LearnCheck>
                Everything is in a box with the title at its top, and the buttons are at the right.
            </LearnCheck>
            <LearnCheck>
                If the result is wide, the stars and the switch are side by side. If it is narrow,
                as on a phone, they are one below the other.
            </LearnCheck>
            <LearnCheck>
                Click next to the card, then use only the keyboard: <kbd>Tab</kbd> to the stars,
                press an arrow key, then <kbd>Tab</kbd> to “Send feedback” and press
                <kbd>Enter</kbd>. The thank-you message appears.
            </LearnCheck>
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                If the code has an error, count the tags. Each <code>&lt;div&gt;</code> needs a
                <code>&lt;/div&gt;</code>. The last lines of the template are:
            </p>
            <CodeView :code="endCode" expanded />
        </details>

        <p>
            The feedback card is finished. Props change how its buttons look, events run your
            functions, <code>v-model</code> connects the answers to your script, and a slot holds
            the “Thank you!”. The next track,
            <router-link :to="{ name: 'learn/build-a-form/field-and-input' }"
                >Build a sign-up form</router-link
            >, checks what people type. For a list with sorting and pages, take
            <router-link :to="{ name: 'learn/show-a-table/columns' }"
                >Show data in a table</router-link
            >.
        </p>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const cardCode = `<div class="card">
    <header class="card-header">
        <h1 class="card-header-title">
            Was this page helpful?
        </h1>
    </header>
    <div class="card-content">
        <!-- all the rest -->
    </div>
</div>`

const columnsCode = `<div class="columns">
    <div class="column">
        <b-rate
            v-model="stars"
            aria-label="Stars"
            show-score />
    </div>
    <div class="column">
        <b-switch v-model="withName">
            Add my name
        </b-switch>
    </div>
</div>`

const endCode = `            </div>
        </div>
    </section>
</template>`
</script>
