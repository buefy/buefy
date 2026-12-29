<template>
    <div class="content">
        <p>
            Look at the top of the result: a few links and a button, with nothing to separate them.
            Most apps have a bar there, with their name and their pages. It's the first part of a
            frame that you build in this track, around a table. The table lists talks from a made-up
            conference about the history of the web. The year is the one a talk looks back to, and
            the rating, out of 10, is what the audience gave it.
        </p>
        <p>
            <code>BNavbar</code> has three places, and each is a slot: <code>brand</code> for the
            name, <code>start</code> for the links and <code>end</code> for what belongs on the
            other side.
        </p>

        <h2>Your task</h2>
        <p>Turn the plain links into a navbar.</p>
        <ol>
            <li>
                <p>Open <code>src/components/AppNavbar.vue</code> and add this at the very top:</p>
                <CodeView :code="scriptCode" lang="typescript" expanded />
                <p>
                    The bar would show up without the import too, because
                    <code>src/main.ts</code> installs all of Buefy. With it, your editor knows the
                    props.
                </p>
            </li>
            <li>
                <p>Replace the <code>&lt;nav&gt;</code>, and all that is in it, with this:</p>
                <CodeView :code="navbarCode" expanded />
                <p>
                    “Home” is <code>active</code>, which gives it a blue background. The class
                    <code>has-text-link-invert</code> makes its text light, so that you can read it
                    there. A screen reader doesn't see the blue. It says “current page” after
                    “Home”, and that comes from <code>aria-current="page"</code>.
                </p>
                <p>
                    Below 1024 pixels, the bar puts <code>start</code> and <code>end</code> behind a
                    menu button. The result is only a part of this window, so you often see it
                    folded here.
                </p>
            </li>
            <li>
                <p>The button is missing. Add it above <code>&lt;/b-navbar&gt;</code>:</p>
                <CodeView :code="endCode" expanded />
                <p>
                    A <code>BNavbarItem</code> is a link. With <code>tag="div"</code> it is only a
                    place for the button.
                </p>
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck
                >Click the menu button at the end of the bar. The links and “Add a throwback” open
                below it.</LearnCheck
            >
            <LearnCheck
                >Press <kbd>Tab</kbd> until the menu button has the focus, then <kbd>Enter</kbd>.
                The links close.</LearnCheck
            >
            <LearnCheck
                >On a computer, zoom out in the browser with <kbd>Ctrl</kbd> and <kbd>−</kbd>, on a
                Mac with <kbd>Cmd</kbd> and <kbd>−</kbd>. When the result is wide enough, the links
                are in a row and the menu button is gone. <kbd>Ctrl</kbd> and <kbd>0</kbd> brings
                you back.</LearnCheck
            >
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>No links in the bar? They have to be inside the <code>start</code> slot:</p>
            <CodeView :code="hintCode" expanded />
        </details>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const scriptCode = `<script setup lang="ts">
import { BButton, BNavbar, BNavbarItem } from 'buefy'
<\/script>`

const navbarCode = `<b-navbar shadow>
    <template #brand>
        <b-navbar-item href="#" class="has-text-weight-bold">
            Throwbacks
        </b-navbar-item>
    </template>
    <template #start>
        <b-navbar-item
            href="#"
            active
            class="has-text-link-invert"
            aria-current="page">
            Home
        </b-navbar-item>
        <b-navbar-item href="#">News</b-navbar-item>
        <b-navbar-item href="#">About</b-navbar-item>
    </template>
</b-navbar>`

const endCode = `<template #end>
    <b-navbar-item tag="div">
        <b-button type="is-primary">Add a throwback</b-button>
    </b-navbar-item>
</template>`

const hintCode = `<template #start>
    ...
    <b-navbar-item href="#">News</b-navbar-item>
    <b-navbar-item href="#">About</b-navbar-item>
</template>`
</script>
