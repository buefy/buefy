<template>
    <div class="content">
        <p>
            The switch and the button are turquoise. In Buefy 0.9 this page was purple, as the old
            Sass lines in its <code>&lt;style&gt;</code> say. Buefy 3 is built on Bulma 1 and has
            Bulma's turquoise.
        </p>
        <p>
            Bulma 1 reads its colors from CSS variables, so a few lines of CSS bring the purple
            back.
        </p>

        <h2>Your task</h2>
        <p>Give the page its old colors back.</p>
        <ol>
            <li>
                <p>In <code>&lt;style&gt;</code>, replace the comment with this:</p>
                <CodeView :code="primaryCode" lang="css" expanded />
                <p>
                    That is <code>#7957d5</code> in three parts, rounded: hue, saturation and
                    lightness. Bulma makes the lighter and darker shades from them. For your own
                    color, search the web for “hex to hsl”.
                </p>
                <p>
                    If your app keeps Sass, this line sets the same color:
                    <code>@use "bulma/sass" with ($primary: #7957d5)</code>. The page
                    <router-link to="/documentation/sass">With Sass</router-link> shows where it
                    goes.
                </p>
            </li>
            <li>
                <p>
                    The text on the button is still dark. Below <code>--bulma-primary-l</code>, make
                    it white:
                </p>
                <CodeView :code="invertCode" lang="css" expanded />
                <p>
                    Sass worked out this color from the purple. With CSS you set it yourself, so
                    check the contrast when you do: white on a light color is hard to read.
                </p>
            </li>
            <li>
                <p>Links had the same color. Add this before the <code>}</code>:</p>
                <CodeView :code="linkCode" lang="css" expanded />
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck> The switch and “Save” are purple. </LearnCheck>
            <LearnCheck> The text on “Save” is white. </LearnCheck>
            <LearnCheck> The link “games of May” is purple too. </LearnCheck>
            <LearnCheck>
                Press <kbd>Tab</kbd> until the switch has the focus, then press
                <kbd>Space</kbd> twice. It turns gray, then purple again.
            </LearnCheck>
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                If nothing changes, check that the lines are inside <code>:root { }</code>, and that
                <code>/*</code> and <code>*/</code> are gone.
            </p>
        </details>

        <h2>Your app can turn dark now</h2>
        <p>
            Buefy 3 follows the device: where it is set to dark, your app is dark too. If your own
            styles are only made for a light page, write
            <code>&lt;html data-theme="light"&gt;</code>. The variables for both are on the page
            <router-link to="/documentation/css-variables">CSS variables</router-link>.
        </p>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const primaryCode = `:root {
    --bulma-primary-h: 256deg;
    --bulma-primary-s: 60%;
    --bulma-primary-l: 59%;
}`

const invertCode = `--bulma-primary-invert-l: 100%;`

const linkCode = `--bulma-link-h: var(--bulma-primary-h);
--bulma-link-s: var(--bulma-primary-s);
--bulma-link-l: var(--bulma-primary-l);
--bulma-link-invert-l: 100%;`
</script>
