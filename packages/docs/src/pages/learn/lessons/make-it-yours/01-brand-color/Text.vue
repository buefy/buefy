<template>
    <div class="content">
        <p>
            Turquoise buttons and blue links: that's how every new Buefy app looks. In this track,
            one of them gets a look of its own. It lists talks from a made-up conference about the
            history of the web. The year is the one a talk looks back to, and the rating, out of 10,
            is what the audience gave it.
        </p>
        <p>
            For another color you don't need Sass. Bulma reads its colors from CSS variables, and
            you can set them in a file of your own. A color has three parts: the hue
            (<code>h</code>), the saturation (<code>s</code>) and the lightness (<code>l</code>).
            Bulma works out lighter and darker shades from them, for example for a button under the
            mouse.
        </p>

        <h2>Your task</h2>
        <p>Make the page violet.</p>
        <ol>
            <li>
                <p>Open <code>src/theme.css</code> and replace the comment with this:</p>
                <CodeView :code="themeCode" expanded />
                <p>
                    <code>primary</code> is the color of buttons and checkboxes,
                    <code>link</code> that of links, tabs and the focus.
                </p>
                <p>
                    <code>invert</code> is the text on top. Bulma doesn't check whether people can
                    read it, so set it together with the color. Text needs a contrast of at least
                    4.5 to 1, and white on this violet has 7 to 1.
                </p>
            </li>
            <li>
                <p>
                    Nobody loads the file yet. In <code>src/App.vue</code>, add this below the other
                    imports:
                </p>
                <CodeView :code="importCode" lang="typescript" expanded />
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck
                >“Sign in”, “Add” and the open tab “List” are violet. The text on the buttons is
                white.</LearnCheck
            >
            <LearnCheck
                >Open “Settings”. The tick is on violet too. Press <kbd>Tab</kbd> until the checkbox
                has the focus. <kbd>Space</kbd> removes the tick and brings it back.</LearnCheck
            >
            <LearnCheck
                >In <code>theme.css</code>, set <code>--bulma-primary-l</code> to <code>85%</code>.
                You can hardly read the buttons now. Then set it back to
                <code>50%</code>.</LearnCheck
            >
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                Nothing is violet? Look for the import in <code>App.vue</code>. If only the tabs
                are, a name is wrong. Each starts with two dashes:
            </p>
            <CodeView :code="hintCode" expanded />
        </details>
        <h2>The numbers of your own color</h2>
        <p>
            Type your color into the color picker of the browser's developer tools and switch it to
            <code>hsl</code>. The same tools show the contrast of any text. What else you can set is
            in the list of
            <router-link to="/documentation/css-variables">CSS variables</router-link>. For more
            than colors, there is a guide that shows how to
            <router-link to="/documentation/change-the-look">change the look</router-link>.
        </p>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const themeCode = `:root {
    --bulma-primary-h: 262deg;
    --bulma-primary-s: 60%;
    --bulma-primary-l: 50%;
    --bulma-primary-invert-l: 100%;

    --bulma-link-h: 262deg;
    --bulma-link-s: 60%;
    --bulma-link-l: 50%;
    --bulma-link-invert-l: 100%;
}`

const importCode = `import './theme.css'`

const hintCode = `--bulma-primary-h: 262deg;`
</script>
