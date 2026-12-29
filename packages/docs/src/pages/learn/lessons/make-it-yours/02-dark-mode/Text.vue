<template>
    <div class="content">
        <p>
            Is your device set to dark? Then the result is dark too, because Bulma follows the
            device on its own, and your violet is hard to see. Is it light? Then you have no way to
            look at the dark page.
        </p>
        <p>
            <code>BThemeSwitcher</code> lets people choose: light, dark, or the same as the system.
            It writes the choice as <code>data-theme</code> on the
            <code>&lt;html&gt;</code> element, and your own CSS can look at that too.
        </p>

        <h2>Your task</h2>
        <p>Add the switcher, and a lighter violet for the dark look.</p>
        <ol>
            <li>
                <p>
                    Open <code>src/components/AppNavbar.vue</code> and add
                    <code>BThemeSwitcher</code> to the import from <code>'buefy'</code>.
                </p>
            </li>
            <li>
                <p>
                    In the <code>end</code> slot, add this before the
                    <code>&lt;b-navbar-item&gt;</code> that holds the button:
                </p>
                <CodeView :code="switchCode" expanded />
                <p>
                    You see three icons. A screen reader says “Color theme” and the names of three
                    radio buttons: “Light theme”, “Dark theme” and “Match system theme”.
                </p>
                <p>
                    In a real app, the browser keeps the choice for the next visit. The result here
                    may not store anything, so “Run again” forgets it.
                </p>
            </li>
            <li>
                <p>Open <code>src/theme.css</code> and add this at the end:</p>
                <CodeView :code="darkCode" expanded />
                <p>
                    The first block is for people who chose “Dark”. The second is for those whose
                    device is dark, unless they chose “Light”. A color that you write directly into
                    your CSS, and not as a variable, stays the same in both looks, so look at every
                    page in both.
                </p>
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck
                >Open the navbar if it is folded, and click the moon icon. The result turns dark,
                and the page around it stays as it is.</LearnCheck
            >
            <LearnCheck>“Sign in” is light violet now, with dark text.</LearnCheck>
            <LearnCheck
                >Press <kbd>Tab</kbd> until the switcher has the focus. The arrow keys change the
                theme.</LearnCheck
            >
            <LearnCheck
                >Click the screen icon, “Match system theme”. The result looks like your device:
                dark if that is dark, light if not.</LearnCheck
            >
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                If the violet stays dark on the dark page, compare the first line of each block. The
                attribute is on the page itself, and not in your app:
            </p>
            <CodeView :code="hintCode" expanded />
        </details>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const switchCode = `<b-navbar-item tag="div">
    <b-theme-switcher />
</b-navbar-item>`

const darkCode = `[data-theme='dark'] {
    --bulma-primary-l: 75%;
    --bulma-primary-invert-l: 10%;
    --bulma-link-l: 75%;
    --bulma-link-invert-l: 10%;
}

@media (prefers-color-scheme: dark) {
    :root:not([data-theme='light']) {
        --bulma-primary-l: 75%;
        --bulma-primary-invert-l: 10%;
        --bulma-link-l: 75%;
        --bulma-link-invert-l: 10%;
    }
}`

const hintCode = `[data-theme='dark'] {`
</script>
